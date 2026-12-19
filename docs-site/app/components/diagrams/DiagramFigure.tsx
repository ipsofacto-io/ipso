import {
  Archive, BookOpen, CheckCircle, Clock, Code, FileText, GitBranch, HardDrives,
  LockKey, MagnifyingGlass, TerminalWindow, TreeStructure, User, XCircle,
} from "@phosphor-icons/react";
import { Fragment } from "react";

import { SemgrepMark } from "../AdoptionFigures";
import type { Diagram, Point } from "./model";
import "./diagram.css";

const symbols = {
  archive: Archive, book: BookOpen, branch: GitBranch, check: CheckCircle,
  clock: Clock, code: Code, file: FileText, lock: LockKey, network: TreeStructure,
  search: MagnifyingGlass, server: HardDrives, terminal: TerminalWindow, user: User,
};

function Landmark({ point, focus = false }: { point: Point; focus?: boolean }) {
  const { title, detail, tool, href, failure, optional } = point;
  const Icon = failure ? XCircle : symbols[point.icon ?? "file"];
  return (
    <div className="dg-point" data-focus={focus} data-failure={failure} data-optional={optional}>
      <span className="dg-symbol" aria-hidden="true">
        {tool === "semgrep" ? <SemgrepMark /> : tool ? (
          <img src={`/tools/${tool}.svg`} alt="" width="30" height="30" />
        ) : <Icon size={28} weight="duotone" />}
      </span>
      <div>
        <strong>{href ? <a href={href}>{title}</a> : title}</strong>
        <span>{detail}</span>
      </div>
    </div>
  );
}

function Wire({ split = false, outgoing = false }: { split?: boolean; outgoing?: boolean }) {
  return (
    <div className="dg-wire" data-split={split} data-out={outgoing} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        {/* Leave a straight shaft behind each tip, even when the curve stretches across tall rows. */}
        <path className="dg-wide" d={split ? "M0 25H25 C48 25 38 50 65 50 H100 M0 75H25 C48 75 38 50 65 50" : "M0 50H100"} />
        <path className="dg-narrow" d={split ? "M25 0V25 C25 48 50 38 50 65 V100 M75 0V25 C75 48 50 38 50 65" : "M50 0V100"} />
      </svg>
      {split && <i />}
    </div>
  );
}

function Relationship({ diagram }: { diagram: Diagram }) {
  if (diagram.kind === "map") {
    return (
      <div className="dg-map">
        <strong className="dg-root">{diagram.root}</strong>
        <div className="dg-branches">
          {diagram.branches.map((point) => <Landmark point={point} key={point.title} />)}
        </div>
      </div>
    );
  }
  if ("points" in diagram) {
    return (
      <div className={`dg-${diagram.kind}`}>
        {diagram.points.map((point, i) => (
          <Fragment key={point.title}>
            {i > 0 && diagram.kind !== "boundaries" && <Wire outgoing={i === 2} />}
            <Landmark point={point} focus={i === 1 && diagram.kind !== "boundaries"} />
          </Fragment>
        ))}
      </div>
    );
  }
  const join = diagram.kind === "join";
  const pair = <div className="dg-pair">{diagram.pair.map((point) => <Landmark point={point} key={point.title} />)}</div>;
  const single = <Landmark point={diagram.single} />;
  return (
    <div className={`dg-${diagram.kind}`}>
      {join ? pair : single}
      <Wire split={join} />
      <Landmark point={diagram.action} focus />
      <Wire split={!join} outgoing />
      {join ? single : pair}
    </div>
  );
}

export function DiagramFigure({ diagram }: { diagram: Diagram }) {
  return (
    <figure className="docs-diagram">
      <figcaption>{diagram.caption}</figcaption>
      <Relationship diagram={diagram} />
    </figure>
  );
}
