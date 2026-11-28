import { LoaderCircle } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

function Spinner({
  className,
  label = "Loading",
  ...props
}: React.ComponentProps<"svg"> & {
  label?: string;
}) {
  return (
    <span className="inline-flex items-center justify-center" role="status">
      <LoaderCircle
        aria-hidden="true"
        className={cn("h-4 w-4 animate-spin text-accent", className)}
        {...props}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export { Spinner };
