# Assessment walkthrough

Use the [quick start](../README.md#run) and a fresh local database. These checks map the brief to observable behavior.

| Item | Where to check |
| --- | --- |
| Unclear requirements | [Written answers](../ANSWERS.md), Q1 covers cancellation without login. |
| AI risk and correction | Q2 discusses a transparent dialog that escaped interaction tests. The README records three AI review decisions. |
| Fastest delivery and deferrals | Q3 gives a two-week team cadence. A personal fastest release and a specific scope cut are unknown. |
| Quality with AI | Q4 describes review and adversarial cases. Selected work describes two projects and responsibilities. |
| Event creation | Enter a title, future local time and seat count. Invalid values keep the form open. |
| Details and availability | Open Clay & Coffee on a fresh database. Six of ten seats are filled. Switch between both roster tabs. |
| Registration | Create a one-seat event and submit a name and email. The first result is confirmed. |
| Waitlist | Use a different email in a private window. Check position one. Add another registration and check position two. |
| Cancellation and promotion | Cancel the confirmed seat in its original browser. The first waiting guest becomes confirmed, the second moves to position one. |
| Edge cases | [Feature integration tests](../tests/registrations/integration) exercise simultaneous writes, duplicates, cancellation ownership, gaps and paging. [Event UI tests](../tests/events/ui) and [registration UI tests](../tests/registrations/ui) cover delayed writes and recovery. |
| Optional enhancement | Cover selection helps distinguish events. The database inspector is a local developer tool and is unavailable in production. |
| Handoff | The repository includes migrations, seed data, source, tests, written responses, setup, assumptions, trade-offs, limitations, time estimate and AI notes. |
