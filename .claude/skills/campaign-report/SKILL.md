---
name: campaign-report
description: Turns weekly or campaign numbers into a short report with a decision. Use when the user shares a CSV, screenshot or typed numbers about ads, chats, bookings or sales, e.g. "تقرير الأسبوع", "الأرقام دي معناها إيه", "أكمل ولا أوقف".
---

# Campaign report

1. Get the numbers from the user's file or message. The expected columns are in `_templates/weekly-numbers.csv`. Read the campaign brief if there is one.
2. Check the data first: missing days, duplicates, impossible values (paid washes above bookings, for example). Report problems before analysing.
3. Calculate with code, not by eye:
   - cost per chat = spend / chats
   - chat to booking = bookings / chats
   - cost per paid wash = spend / paid washes
   - average value = revenue / paid washes
   - repeat rate = repeat customers / paying customers, only if the number of paying customers is known
   Leave a metric out when its inputs are missing or zero, and say so.
4. Find the weakest step in chat, booking, payment, repeat.
5. Write the report:
   - **القرار:** continue, change or stop, in one sentence.
   - **الأرقام:** a table with the previous period and the target where they exist.
   - **ليه:** the likely cause. Separate what the data shows from what you guess.
   - **الأسبوع الجاي:** at most three actions.
6. With fewer than about 30 chats, say the sample is too small for a firm conclusion.
7. Save to `reports/`.
