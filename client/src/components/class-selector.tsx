import { Button } from "@/components/ui/button";

interface ClassSelectorProps {
  selectedClass?: number;
  onClassSelect: (classNum: number) => void;
}

export default function ClassSelector({ selectedClass, onClassSelect }: ClassSelectorProps) {
  const classes = [6, 7, 8, 9, 10, 11, 12];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
      {classes.map((classNum) => (
        <Button
          key={classNum}
          variant={selectedClass === classNum ? "default" : "outline"}
          className="h-20 flex flex-col items-center justify-center space-y-2 transition-all duration-200 transform hover:scale-105"
          onClick={() => onClassSelect(classNum)}
          data-testid={`button-class-${classNum}`}
        >
          <div className="text-2xl font-bold">{classNum}</div>
          <div className="text-sm">Class</div>
        </Button>
      ))}
    </div>
  );
}
