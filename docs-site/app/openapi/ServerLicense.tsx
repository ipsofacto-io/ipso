import { CaretRight } from "@phosphor-icons/react";

import license from "../../content/synced/ipso-server/LICENSE?raw";

import { licenseBlocks, type LicenseBlock } from "./license";

const blocks = licenseBlocks(license);
const title = blocks.find((block) => block.kind === "title")?.text ?? "License terms";

function Block({ block }: { block: LicenseBlock }) {
  switch (block.kind) {
    case "title":
      return null;
    case "heading":
      return block.level === 3 ? <h3>{block.text}</h3> : <h4>{block.text}</h4>;
    case "list":
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case "link":
      return (
        <p>
          <a href={block.url}>{block.url}</a>
        </p>
      );
    case "paragraph":
      return <p>{block.text}</p>;
  }
}

export function ServerLicense() {
  return (
    <section className="docs-license" aria-labelledby="license">
      <h2 id="license">License</h2>
      <p>
        This page is generated from a pinned copy of <code>api/openapi.yaml</code> in ipsofacto-io/ipso-server. Copyright 2026 Luca Bertelli. It is licensed under the Functional Source License, Version 1.1, ALv2 Future License (FSL-1.1-ALv2). It is not covered by the Apache-2.0 license of ipso.
      </p>
      <details>
        <summary>
          <span>Read the license terms</span>
          <CaretRight className="docs-license-caret" size={12} weight="bold" aria-hidden="true" />
        </summary>
        <div className="docs-license-terms">
          <p className="docs-license-title">{title}</p>
          {blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </div>
      </details>
    </section>
  );
}
