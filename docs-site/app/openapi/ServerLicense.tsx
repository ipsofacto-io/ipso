import license from "../../content/synced/ipso-server/LICENSE?raw";

export function ServerLicense() {
  return (
    <section className="docs-license" aria-label="License of the copied control plane API">
      <p>Copyright 2026 Luca Bertelli.</p>
      <p>
        This page is generated from a pinned copy of <code>api/openapi.yaml</code> in ipsofacto-io/ipso-server. It is licensed under the Functional Source License, Version 1.1, ALv2 Future License. It is not covered by the Apache-2.0 license of ipso. The terms are:
      </p>
      <pre>
        <code>{license.trim()}</code>
      </pre>
    </section>
  );
}
