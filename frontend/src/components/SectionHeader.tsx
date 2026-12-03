interface SectionHeaderProps {
  index?: string;
  title: string;
  description?: string;
  as?: "h1" | "h2";
}

export function SectionHeader({
  index,
  title,
  description,
  as = "h2",
}: SectionHeaderProps) {
  const Heading = as;
  return (
    <div className="section-head">
      {index && <span className="section-index">{index}</span>}
      <Heading>{title}</Heading>
      {description && <p>{description}</p>}
    </div>
  );
}
