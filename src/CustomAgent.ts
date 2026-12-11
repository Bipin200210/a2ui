
import { AbstractAgent } from "@ag-ui/client";
import type { BaseEvent, RunAgentInput } from "@ag-ui/core";
import { Observable } from "rxjs";

export class CustomAgent extends AbstractAgent {
  override run(_input: RunAgentInput): Observable<BaseEvent> {
    return new Observable<BaseEvent>((subscriber) => {
      subscriber.error(
        new Error(
          "Direct agent execution is disabled. Configure CopilotKit Cloud instead."
        )
      );
    });
  }
}
