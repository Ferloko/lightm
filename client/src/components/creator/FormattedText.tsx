import type { PageBlock, TextRun } from "@/lib/pageBlocks";
import { safeLink } from "@/lib/creator";

export function textRuns(block: PageBlock): TextRun[] {
  return block.runs?.map(r => r.text).join("") === block.content ? block.runs : [{ text: block.content }];
}

function Run({ run }: { run: TextRun }) {
  const href = safeLink(run.link);
  let value: React.ReactNode = run.text;
  if (run.bold) value = <strong>{value}</strong>;
  if (run.italic) value = <em>{value}</em>;
  if (run.highlight) value = <mark>{value}</mark>;
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {value}
    </a>
  ) : (
    value
  );
}
export function FormattedText({ block }: { block: PageBlock }) {
  const runs = textRuns(block);
  if (!block.list)
    return (
      <>
        {runs.map((r, i) => (
          <Run key={i} run={r} />
        ))}
      </>
    );
  const lines: TextRun[][] = [[]];
  runs.forEach(r =>
    r.text.split("\n").forEach((text, i) => {
      if (i) lines.push([]);
      lines[lines.length - 1].push({ ...r, text });
    })
  );
  const Tag = block.list === "numbers" ? "ol" : "ul";
  return (
    <Tag className="public-block public-block--paragraph creator-list">
      {lines.map((line, i) => (
        <li key={i}>
          {line.map((r, j) => (
            <Run key={j} run={r} />
          ))}
        </li>
      ))}
    </Tag>
  );
}
