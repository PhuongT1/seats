# Written questions

## 1. What did you do when requirements were unclear?

The Seats brief says an attendee can cancel but leaves open how the app knows which attendee is making the request. I wanted to avoid giving everyone with the event link a cancel button for every name. For this small demo, the browser that signed up owns the registration. The trade-off is that someone switching devices would need a recovery mechanism, which I would address with a verified email link.

## 2. When did AI-generated code go wrong?

During the Seats build, an AI-generated edit introduced invalid JavaScript in the cancellation message. The API tests still passed because they never executed the browser script. A Chrome smoke test caught the problem when the event heading stayed hidden and the browser reported a syntax error. The fix simplified the message and added a syntax check to the test command, followed by another run through the actual UI.

## 3. How quickly have you delivered something real, and what did you defer?

A recent example I can time precisely is this local Seats demo. With AI assistance, the first working signup and promotion flow was running in a browser within about ten minutes of starting the repository. I kept the scope to one server and one database and deferred account management, email delivery and hosted deployment. That left room to check what happens when two people try to take the last seat.

## 4. How do you keep quality high when using AI?

I give the assistant project rules and narrow the context to the task, whether it is a bug investigation, a feature or a refactor. I review the change against the business rule and look for ways the happy path could be misleading. For Seats, a successful signup alone tells me very little. I also want evidence that a second browser cannot cancel my spot and that simultaneous requests cannot both claim the last seat.

## Selected work

**Schumpeter 3.0 at Maincontents** — I worked across the frontend and backend of an entrepreneurship training platform. I built step-by-step deck workflows and Node.js/NestJS APIs for configuration, deck data and validation.

**KidZania** — I led seven frontend developers across customer booking and administration applications. My work included reusable forms, tables, permission-based actions and coordination with backend, design and QA.
