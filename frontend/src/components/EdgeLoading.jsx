/** A small SVG dash travels around the actual rounded box, not a rotating overlay. */
export default function EdgeLoading() {
  return (
    <svg className="crawler-edge-loading" aria-hidden="true" focusable="false" width="100%" height="100%">
      <rect className="edge-base" x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)" rx="17" />
      <rect className="edge-trail" x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)" rx="17" pathLength="100" />
      <rect className="edge-beam" x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)" rx="17" pathLength="100" />
      <rect className="edge-tip" x="1.5" y="1.5" width="calc(100% - 3px)" height="calc(100% - 3px)" rx="17" pathLength="100" />
    </svg>
  );
}
