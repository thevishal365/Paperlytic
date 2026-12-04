import { ChevronDown, LayoutList, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const subjects = [
  "Physics",
  "Chemistry",
  "Biology",
  "Mathematics",
  "Biochemistry",
  "Nanoscience",
  "Quantum Mechanics",
  "Computer Science",
  "Artificial Intelligence",
  "Machine Learning",
  "Quantum Computing",
  "Medicine",
  "Public Health",
  "Genetics",
  "Microbiology",
  "Data Science",
  "Neuroscience",
  "Psychology",
  "Sociology",
  "Economics",
  "Deep Learning",
  "Robotics",
];

const description = "Shortcuts search paper titles and journals for the selected term.";

type SubjectProps = {
  selected: string | null;
  allPapers: boolean;
  onSelect: (subject: string | null) => void;
};

function SubjectOptions({
  selected,
  allPapers,
  onSelect,
  entries,
}: SubjectProps & { entries: string[] }) {
  return (
    <ul aria-label="Subject shortcuts" className="subject-list">
      <li>
        <button type="button" aria-pressed={allPapers} onClick={() => onSelect(null)}>
          <LayoutList className="size-4" aria-hidden="true" /> All papers
        </button>
      </li>
      {entries.map((subject) => (
        <li key={subject}>
          <button
            type="button"
            aria-pressed={selected === subject}
            onClick={() => onSelect(subject)}
          >
            {subject}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function DesktopSubjects(props: SubjectProps) {
  const [expanded, setExpanded] = useState(false);
  const entries = expanded ? subjects : subjects.slice(0, 8);
  const visible =
    props.selected && !entries.includes(props.selected) ? [...entries, props.selected] : entries;
  return (
    <aside aria-labelledby="subjects-title" className="subject-rail">
      <h2 id="subjects-title" className="text-base font-semibold">
        Subject shortcuts
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      <div id="desktop-subject-options">
        <SubjectOptions {...props} entries={visible} />
      </div>
      <Button
        variant="ghost"
        className="mt-2 min-h-11 w-full justify-between text-primary"
        aria-expanded={expanded}
        aria-controls="desktop-subject-options"
        onClick={() => setExpanded((current) => !current)}
      >
        {expanded ? "Show fewer subjects" : "Show all subjects"}
        <ChevronDown className={expanded ? "rotate-180" : undefined} aria-hidden="true" />
      </Button>
    </aside>
  );
}

export function MobileSubjects(props: SubjectProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    function closeOnDesktop() {
      if (desktop.matches) setOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [open]);

  return (
    <div className="lg:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            className="min-h-11 max-w-full justify-start whitespace-normal text-left"
          >
            <SlidersHorizontal aria-hidden="true" />
            {props.selected ? `Subject: ${props.selected}` : "Browse subjects"}
            <ChevronDown aria-hidden="true" />
          </Button>
        </SheetTrigger>
        <SheetContent
          side="bottom"
          className="subject-sheet flex max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-t-xl bg-card"
        >
          <SheetTitle>Subject shortcuts</SheetTitle>
          <SheetDescription className="mt-2 pr-8">{description}</SheetDescription>
          <div className="-mx-1 min-h-0 overflow-y-auto overscroll-contain px-1">
            <SubjectOptions
              {...props}
              entries={subjects}
              onSelect={(subject) => {
                props.onSelect(subject);
                setOpen(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
