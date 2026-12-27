// Internal test sink for S02 drill alerts (S02-R024, S02-R027). It is the ONLY destination a drill may address: a
// repository-local, in-memory JSONL log (suggested file name s02-test-sink.log). It performs no I/O. Every recipient must
// be a role label on the reserved `.test.invalid` domain; anything else (a real mailbox, a phone number, an SNS ARN, a URL)
// is refused before anything is recorded. This module must stay free of network, process and cloud imports (a structural
// test scans it).
export class RealPagingRefused extends Error {
  constructor(recipient: string) {
    super(`refused: "${recipient}" is not an internal test role`);
    this.name = "RealPagingRefused";
  }
}

const TEST_ROLE = /^role:[a-z0-9-]+@test\.invalid$/;

export interface TestAlert {
  runId: string;
  risk: string;
  recipients: readonly string[];
  subject: string;
  synthetic: true;
}

export class TestSink {
  readonly name = "s02-test-sink.log";
  #lines: string[] = [];

  emit(alert: TestAlert): void {
    if (alert.recipients.length === 0) throw new RealPagingRefused("(no recipient)");
    for (const r of alert.recipients) if (!TEST_ROLE.test(r)) throw new RealPagingRefused(r);
    this.#lines.push(JSON.stringify(alert));
  }

  lines(): readonly string[] {
    return this.#lines;
  }

  alerts(): TestAlert[] {
    return this.#lines.map((l) => JSON.parse(l) as TestAlert);
  }
}
