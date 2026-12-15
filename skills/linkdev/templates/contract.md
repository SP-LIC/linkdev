# Contract - <change-name>

This file is the only agreement between the ends. Every end's design and implementation follow it; cross-end behavior it does not state is undefined. After the owner confirms it, it changes only through a decision in `ledger.md`; the amended place cites the decision ID.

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

## 6. Config

Every config field this change reads or adds. The meaning and format of a field come from the owner, shown by a real sample value, never from the proposal's own reading. "Precedent" is an existing field of the same kind in the project: where it is filled in and how the code loads it.

| Table | Field | Type | Meaning | Real sample value (from the owner) | Precedent: existing field, and how it is loaded (file and function) | Filled in by | Read by |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

Rows this change adds or changes, and identifiers it allocates (feature numbers, table IDs, protocol codes). An identifier is checked against the latest version of the source, not a local copy.

| Source table or file | Rows or identifiers | Precedent row | Checked free in the latest source: by, date |
|---|---|---|---|
| | | | |

Text shown to the user: <the mechanism each kind of text goes through, and its precedent; or none>

## 7. Other agreements

Cross-end agreements other than protocol and config that this change touches: message formats between servers, keys and structures in shared storage, HTTP interfaces. For each: the ends involved, who writes and who reads, structure and lifetime. Write "none" if there are none.

## 8. Compatibility

How an older build of an end behaves when it meets this change; whether the ends must be released together; otherwise the order in which they go live, what a user meets between the first and the last, and what switches the feature on.

## 9. Open questions and amendments

Questions are `Q-n` in the ledger; list the open ones that concern the contract. Amendments made after confirmation are `D-n` in the ledger; list them with the section they changed.

| Ledger ID | Section | Status |
|---|---|---|
| | | |
