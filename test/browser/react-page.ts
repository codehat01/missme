import { createElement as h, StrictMode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { MissMe } from "../../src/react.js";

const old = Date.now() - 40 * 86_400_000;

function App() {
  const [since, setSince] = useState(old);
  const [count, setCount] = useState(0);
  const [cleaned, setCleaned] = useState(0);
  const [shown, setShown] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  return h("main", null,
    h("button", { id: "render", onClick: () => setCount(count + 1) }, `renders ${count}`),
    h("button", { id: "save", onClick: () => setSince(Date.now()) }, "save"),
    h("button", { id: "age", onClick: () => setSince(old - 1000) }, "age"),
    h("button", { id: "toggle", onClick: () => setShown(!shown) }, "toggle"),
    h("button", { id: "ref", onClick: () => ref.current?.setAttribute("data-ref", "yes") }, "ref"),
    h("output", null, `cleaned ${cleaned} at ${count}`),
    shown && h(MissMe, { ref, id: "card", className: "mine", since: new Date(since), onClean: () => setCleaned(cleaned + 1), style: { width: 400 } },
      h("div", { style: { height: 200, borderRadius: 18, background: "#fff" } }, `body ${count}`))
  );
}

createRoot(document.getElementById("root")!).render(h(StrictMode, null, h(App)));
