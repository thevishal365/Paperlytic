// Only an ephemeral in-memory PostgreSQL instance. No connection string.
const { PGlite } = require("@electric-sql/pglite");
const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const migration = (name) => readFileSync("supabase/migrations/" + name + ".sql", "utf8");

async function test(type) {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create role service_role;
    create schema auth;
    create function auth.uid() returns uuid language sql as 'select null::uuid';
    create table auth.users (id uuid primary key default gen_random_uuid());
    insert into auth.users select gen_random_uuid() from generate_series(1,2);
    create table articles (doi text primary key, date ${type}, created_at timestamptz default now());
    create function test_now() returns timestamptz language sql as
      $$ select current_setting('test.instant')::timestamptz $$;
    set time zone 'America/New_York';
    ${migration("20260921101628_ingestion_logging")}
    ${migration("20260921103029_ingestion_lease")}
    ${migration("20261006000000_bookmarks")}
  `);
  const sql = migration("20261227000000_monthly_retention")
    .replaceAll("pg_catalog.clock_timestamp()", "public.test_now()")
    .replaceAll("pg_catalog.statement_timestamp()", "public.test_now()");
  const script = (name) => readFileSync("supabase/scheduler/retention-" + name + ".sql", "utf8");
  const preview = script("audit").split("with limits as (")[1].split("rollback;")[0];
  const clean = "select public.cleanup_paperlytic_month()";
  for (const date of ["2028-03-01", "2027-02-01", "2027-03-01", "2027-05-01", "2027-01-01"]) {
    await db.exec("begin");
    await db.exec(`
      set test.instant = '${date} 00:00:00+05:30';
      insert into articles(doi,date) values ('old',date '${date}'-1),('missed',date '${date}'-70),('current','${date}');
      insert into bookmarks(user_id,doi,title,created_at)
      select id, age::text,'test',test_now()-age from auth.users cross join
      (values (interval '1 second'),(interval '70 days'),(interval '0 seconds')) t(age);
      insert into ingestion_runs(started_at,status) values
      (test_now()-interval '720 hours','completed'),(test_now()-interval '720 hours 1 second','completed');
      insert into ingestion_subject_results(run_id,subject,status) select id,'subject','ok' from ingestion_runs;
      ${type === "text" ? "insert into articles values ('bad','2023-02-29'),('empty',''),('junk','0000-00-00'),('partial','2024-1-1');" : ""}
      ${sql}
      ${sql}
      ${type === "text" ? "insert into articles values ('invalid','2024-02-31'),('short','2025-2-1'),('blank','');" : ""}
      insert into articles(doi,date) values ('late',date '${date}'-1),('missing',null),('next',date '${date}'+32);
      insert into articles(doi,date) values ('current','${date}') on conflict(doi) do nothing;
    `);
    const { articles, bookmarks, ingestion_runs, ingestion_subject_results, malformed_dates } = (
      await db.query("with limits as (" + preview.replaceAll("now()", "test_now()").trim())
    ).rows[0];
    assert.equal(malformed_dates, type === "text" ? 4 : 0);
    assert.deepEqual(
      [articles, bookmarks, ingestion_runs, ingestion_subject_results],
      [2, 4, 1, 1],
    );
    if (date === "2027-01-01") {
      await db.exec("set test.instant='2026-12-31 18:29:59.999+00';" + clean);
      for (const [table, expected] of Object.entries({
        articles: type === "text" ? 7 : 3,
        bookmarks: 6,
        ingestion_runs: 2,
        ingestion_subject_results: 2,
      })) {
        assert.equal((await db.query("select count(*) n from " + table)).rows[0].n, expected);
      }
      await db.exec("set test.instant='2026-12-31 18:30:00+00'");
    }
    await db.exec(`
      ${clean}; ${clean};
    `);
    for (const [table, count] of Object.entries({
      articles: type === "text" ? 5 : 1,
      bookmarks: 2,
      "auth.users": 2,
      ingestion_lease: 1,
      ingestion_runs: 1,
      ingestion_subject_results: 1,
    })) {
      const rows = (await db.query("select * from " + table)).rows;
      assert.equal(rows.length, count, date + " " + table);
      if (table === "articles")
        assert.deepEqual(
          rows.map((r) => r.doi).sort(),
          type === "text" ? ["bad", "current", "empty", "junk", "partial"] : ["current"],
        );
      if (table === "bookmarks") assert.ok(rows.every((row) => row.doi === "00:00:00"));
    }
    assert.equal(
      (
        await db.query(
          "select has_function_privilege('authenticated','public.cleanup_paperlytic_month()','execute') as allowed",
        )
      ).rows[0].allowed,
      false,
    );
    // A fresh write uses the database clock even if a client sends a stale timestamp.
    await db.exec(`
      insert into bookmarks(user_id,doi,title,published_date,created_at)
      select id,'new','paper','${date}',test_now()-interval '90 days' from auth.users
      on conflict(user_id,doi) do update set published_date=excluded.published_date;
      update bookmarks set created_at=test_now()-interval '1 year' where doi='new';
      ${clean};
    `);
    assert.equal(
      (await db.query("select * from bookmarks where doi='new' and created_at=test_now()")).rows
        .length,
      2,
    );
    await assert.rejects(
      db.exec(
        "insert into bookmarks(user_id,doi,title,published_date) select id,'stale','paper','2000-01-01' from auth.users",
      ),
      /current-month registration/,
    );
    await db.exec("rollback");
  }
  // Stub only the pg_cron catalog/API. No real job can be scheduled.
  await db.exec(`
    create schema cron;
    create table cron.job(jobid bigserial primary key,jobname text,schedule text,command text,
      active boolean default true, database text default current_database(), username text default current_user);
    create function cron.schedule(text,text,text) returns void language sql as
      $$ insert into cron.job(jobname,schedule,command) values($1,$2,$3) $$;
    create function cron.alter_job(bigint,schedule text,command text,active boolean) returns void language sql as
      $$ update cron.job set schedule=$2,command=$3,active=$4 where jobid=$1 $$;
    set cron.timezone = 'GMT';
    ${sql}
  `);
  await db.exec(script("audit"));
  const report = (await db.query(script("editor-audit"))).rows[0].retention_audit;
  assert.equal(report.article_date_type, type);
  assert.deepEqual(report.article_date_range_indexes, ["articles_retention_feed_idx"]);
  assert.equal(report.counts.articles.total, 0);
  const schedule = script("cron");
  await assert.rejects(db.exec(schedule), /Missing audited/);
  await db.exec(
    "insert into cron.job(jobname,schedule,command) values('prune_articles_job','0 3 * * *','legacy')",
  );
  await assert.rejects(db.exec(schedule), /Review existing/);
  await db.exec("update cron.job set command=' select public.prune_old_articles(); '");
  await db.exec("update cron.job set active=false");
  await assert.rejects(db.exec(schedule), /configuration changed/);
  await db.exec("update cron.job set active=true");
  await db.exec(schedule);
  await db.exec(schedule);
  assert.deepEqual((await db.query("select jobname,schedule,command from cron.job")).rows, [
    {
      jobname: "prune_articles_job",
      schedule: "30 * * * *",
      command: "select public.cleanup_paperlytic_month();",
    },
  ]);
  await db.exec(
    "insert into cron.job(jobname,command) values('other','delete from public.articles')",
  );
  await assert.rejects(db.exec(schedule), /competing jobs/);
  await db.exec("set cron.timezone='America/New_York'");
  await assert.rejects(db.exec(schedule), /Verify cron timezone/);
  await db.close();
  console.log(type, "Five isolated PostgreSQL rollover scenarios passed");
}
test("text")
  .then(() => test("date"))
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
