# Product

Mala stall queue board: a two-screen order tracker for a one-person Thai mala (หม่าล่า) street stall.

## Platform

web

## Stack

Static HTML, CSS and vanilla JavaScript. No build step. Data in the browser's localStorage. Chrome on Windows.

## Users

One stall owner, selling alone, hands often busy or greasy. Types fast on a keyboard. Customers never touch the system and never log in.

## Product Purpose

Stop the owner losing track of orders during a rush. For each order it answers at a glance: whose is it, grilled or shabu, how spicy, how much, paid or not, and paid how.

## Positioning

A reminder board, not a point-of-sale system. No menu items, no stock, no receipts.

## Operating Context

- Asus ZenBook Duo UX481FL. Top screen 1920x1080, viewed only by the owner: the queue board. Bottom screen (ScreenPad Plus) 1920x515, touch: the controls. The bottom screen is very wide and very short.
- Outdoor or semi-outdoor market stall, evening, mixed lighting, smoke and steam, glances of one second.
- Internet is available but may drop; the stall must keep working offline.

## Capabilities and Constraints

- Order: queue number (automatic), customer name, type (ปิ้งย่าง grilled / ชาบู shabu), spice for grilled only (ไม่เผ็ด, น้อย, กลาง, มาก), food price, dipping sauce cups at 10 baht each (shabu starts at 1, grilled at 0), paid or unpaid, payment method (เงินสด, โอน, โครงการรัฐ), status (รอทำ, กำลังทำ, เสร็จ, รับแล้ว), note.
- Customers may pay before or after pickup.
- End-of-day summary: order count, total, split by payment method, unpaid total. Start-new-day action.
- Planned later, not in the first build: voice entry in Thai, cloud mirror with history and analysis (without customer names), Telegram input.

## Brand Commitments

The owner asked for a beautiful interface that does not look AI-generated. No logo or existing identity. Interface language is Thai.

## Evidence on Hand

None. No photos, logo or menu supplied.

## Product Principles

- One glance, one answer. Unpaid orders must be impossible to miss.
- Every action is one touch on a large target. Typing is only for the name, the price and the note.
- Never lose an order: data survives a reload or a closed window.

## Accessibility & Inclusion

Touch targets at least 56px on the short bottom screen. Status is never carried by color alone. Text readable at arm's length.
