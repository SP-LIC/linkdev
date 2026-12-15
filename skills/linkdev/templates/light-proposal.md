# Proposal - <change-name>

Light path. This one document holds the proposal, the contract and the acceptance checklist. After the owner confirms it, the contract section changes only through a decision in `ledger.md`.

## 1. Why and what

- Requirement source:
- Why:
- What changes, in each end:
- UI: <the layout source for each screen and where its entry point is; or no UI>
- Out of scope: <including anything still undecided, written as "undecided, not implemented">
- Why the light path fits: <which conditions hold>

## 2. Contract

Fill in what this change touches; write "unchanged" for the rest.

### Protocol messages

#### <MessageName>

- Change: added / modified
- Direction: <requester> → <responder>; or pushed by <pusher>
- Protocol code:

| Field | Type | Required | Meaning and unit | Value range and default |
|---|---|---|---|---|
| | | | | |

### Error codes

| Error code | Trigger condition | Produced by | How the other end handles it |
|---|---|---|---|
| | | | |

### Sequencing, repeated requests, reconnect

<the order of request, response and push; what a repeated request does; how state is restored after a reconnect>

### Authority and validation

<who decides each piece of data, and where it is validated>

### Config

The meaning and format of a field come from the owner, shown by a real sample value.

| Table | Field | Type | Meaning | Real sample value (from the owner) | Precedent: existing field, and how it is loaded (file and function) | Filled in by | Read by |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

Rows this change adds or changes, and identifiers it allocates (feature numbers, table IDs, protocol codes). An identifier is checked against the latest version of the source, not a local copy.

| Source table or file | Rows or identifiers | Precedent row | Checked free in the latest source: by, date |
|---|---|---|---|
| | | | |

Text shown to the user: <the mechanism each kind of text goes through, and its precedent; or none>

### Compatibility

<how an older build of an end behaves; the order in which the ends go live and what a user meets in between>

## 3. Design

One short subsection per end: files added or changed, and what each does.

## 4. Existing behavior relied on

Every claim about how existing code behaves, with the code that was read or the run that showed it. No independent review checks these before coding, so each one must be solid.

| Statement | Evidence: file and function that was read, or what was run and observed | How the design uses it |
|---|---|---|
| | | |

## 5. Acceptance checklist

What must be true for the change to be accepted. Usually ten to thirty checks.

| ID | Check | Steps | Expected result | Priority | Environment | Execution |
|---|---|---|---|---|---|---|
| TC-XXX-001 | action + object + expectation | 1) <br>2) | 1) <br>2) | P0 | | automatic / semi-automatic / manual |

Cover at least: the main flow; every error code above; request failure or timeout; a repeated request; reconnect; for every config field, the owner's sample value and an empty value. Write the reason for anything left out.

- Accounts or one-time state needed, and how state is reset:
- Checks that cannot run in the main environment, and the waiver or deferral that covers each:
