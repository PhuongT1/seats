# Written questions

## 1. Describe a time the requirements were unclear. What did you do?

The Seats brief allowed attendees to cancel, but it didn’t say how to prove a registration belonged to them. A public list shows names, so letting anyone cancel by name or registration ID could cost someone else their seat. I chose a browser cookie for the demo and made the server check ownership before deleting a registration. The form explains that cancellation works in the same browser. For a public launch I’d ask how often attendees switch devices and offer a verified email link for recovery.

## 2. Tell us about a time AI-generated code was wrong or risky. How did you catch it and what did you do?

In Chrome’s Network panel, I noticed the AI-generated event page kept requesting data while I was reading it. Moving to page two of Attendees also sent paging parameters for the waitlist and my own registrations. I asked for one list per request and separate cache entries for each tab and page. A browser test now checks the actual requests when I switch tabs and go back. The page now stays quiet while I read it. To see a cancellation from another device, I can reload or return to the tab after 30 seconds.

## 3. What is the fastest you have shipped something real? What did you skip or defer?

My previous teams delivered several features in a two-week sprint. I don’t have a reliable start-to-release time for a single production feature. The clearest example I can time is this take-home, where the first working version and checks took about 70 minutes. I prioritized signup, cancellation and the race for the last seat because an overbooking would undermine the entire product. I deferred cross-device recovery and email notifications. A reviewer can verify promotion in two browser windows without setting up an email provider.

## 4. How do you keep quality high when AI makes it easy to produce a lot of code quickly?

Before asking AI for code, I write down what must stay true and how I’ll know if it breaks. For Seats, twenty simultaneous requests for one seat should produce one confirmation and nineteen distinct positions in order. I want that check against PostgreSQL because a mocked database can hide a locking mistake. I also inspect the result in a browser. In this project I caught a transparent dialog that passed the click tests, so the browser checks now cover rendered colors and disabled controls during submission.

## Selected work

**Schumpeter 3.0 at Maincontents** — I worked across the frontend and backend of an entrepreneurship training platform. I built step-by-step deck workflows and Node.js/NestJS APIs for configuration, deck data and validation.

**KidZania** — I led seven frontend developers across customer booking and administration applications. My work included reusable forms, tables, permission-based actions and coordination with backend, design and QA.

[GitHub](https://github.com/PhuongT1) · [Seats source and tests](https://github.com/PhuongT1/seats)
