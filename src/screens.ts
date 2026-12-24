import { brand, components } from "./design.ts";
import { guide } from "./guides.ts";
import type { Screen } from "./mock/model.ts";
import { decision, overview, paused, payments, policyChecks, setup, unreachable } from "./owner.ts";
import type { Session } from "./shell.ts";

export function render(screen: Screen, session: Session) {
  switch (screen) {
    case "overview": return overview(session);
    case "payments": return payments(session);
    case "payment":
    case "denied": return decision(screen, session);
    case "policy": return policyChecks(session);
    case "setup": return setup(session);
    case "locked": return unreachable(session);
    case "paused":
    case "timeout": return paused(screen, session);
    case "brand": return brand();
    case "components": return components();
    default: return guide(screen, session);
  }
}
