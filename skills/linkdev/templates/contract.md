# Contract delta - <change-name>

This file is the only agreement between the ends. Every end's design and implementation follow it; cross-end behavior it does not state is undefined.

## 1. Protocol messages

One subsection per message added or changed.

### <MessageName>

- Change: added / modified / deprecated
- Direction: <requester> → <responder>; or pushed by <pusher>
- Protocol code:
- Purpose:

| Field | Type | Required | Meaning and unit | Value range and default |
|---|---|---|---|---|
| | | | | |

## 2. Error codes

| Error code | Trigger condition | Produced by | How the other end handles it |
|---|---|---|---|
| | | | |

## 3. Sequencing

Numbered steps for one complete interaction: the order of request, response and push, and each end's state after every step.

## 4. Authority and validation

| Data or rule | Authoritative end | Where validated | Notes |
|---|---|---|---|
| | | | |

## 5. Idempotency and reconnect

- Repeated request:
- After a request times out or fails:
- How state is restored after a reconnect:

## 6. Config structure

| Table | Field | Type | Meaning | Filled in by | Read by |
|---|---|---|---|---|---|
| | | | | | |

## 7. Other agreements

Cross-end agreements other than protocol and config that this change touches: message formats between servers, keys and structures in shared storage, HTTP interfaces. For each: the ends involved, who writes and who reads, structure and lifetime. Write "none" if there are none.

## 8. Compatibility

How an older build of an end behaves when it meets this change; whether the ends must be released together.

## 9. Open questions

| ID | Question | Who answers | Blocking |
|---|---|---|---|
| | | | |
