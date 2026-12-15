# Dommi: design brief

A companion to [Subbi](https://github.com/asonichero/subbi), turned round. In Subbi you're the Dom and the app plays a sub. In Dommi the app plays your Dom/me, you're the sub, and the rules are about your real life: getting up, checking in, focusing, going to bed. Your Dom/me keeps you to them, sits with you while you work, praises what you keep, and, if you've opted in, gives you real discipline for what you don't: instructed, counted, matched to Subbi's scale and tailored to you.

This brief records the decisions made so far. The open questions are at the end.

## Decisions

| Area | Decision |
|---|---|
| Your Dom/me | Made in the creator, as Subbi's sub is. Dommi is the app's name, not theirs. Any gender: a woman's body or a man's, with pronouns chosen. Their name: one of the suggestions that fit, or one you choose. Their look, their style (strict, nurturing, playful or cool, after Subbi's four resistance styles), what you call them and what they call you. Everything they say carries pronoun fills, as Subbi's lines do. |
| You | A real adult, the sub. Unseen, as the Dom is in Subbi: your taps are your answers. |
| Rules | A library of rules about your real life, with times and strictness you set: the morning check-in, a focus block, bedtime, screens off by a time, a tidy space, and more to come. Each tracks its consistency, as in Subbi. Each is a task rule or a conduct rule, which matters when you're ill. |
| Catching | Subbi's four, turned round: in the act (a focus session left, a check-in missed), evidence (a deadline gone by, a "show me" spot check), confession (the bedtime debrief) and lies (a breach of its own). |
| Focus | Subbi's focus timer at the centre: your Dom/me sets a block and sits with you while you do it. |
| Discipline | Subbi's consequences, weights and fit, unchanged. Real instructed discipline is a feature, opted into in the terms, with your own implements, calibrated to you. |
| Safety | The traffic lights. No customisable safeword: red is the word. |
| Memory | Scripted and offline, as Subbi's: an event log with salience that fades, and lines that say it back. Built so a Claude layer could be added later; it would voice your Dom/me, never decide what happens. |
| Platform | An installable web app (PWA), mobile first, no build step. The engine is ported from Subbi as Subbi's was from Thorn, each file saying where it came from. |
| Time | Real time, on your clock. Away, ill and impaired each pause things, differently (below). |
| Notifications | Web push through a small relay that knows only when to ping you. Everything else stays on the device. |
| Content | As in Subbi, clothes come down for discipline and marks are reported. A correction is given over underwear at most, and bare if the terms allow it. No sexual content. |
| Audience | An 18+ gate, terms and a privacy note before anything else. |
| Fail state | Your Dom/me never walks out on you. Repeated misses or reds bring the serious talk, which lowers the bar rather than raising it. |

## Ground rules

These are fixed parts of the design, not settings.

- **Adults only.** An 18+ gate comes before anything else.
- **Terms first.** Your first conversation with your Dom/me is the terms: the rules, what they may give you, your implements and positions, and your limits. Terms can be changed later, and some things only open with trust.
- **The traffic lights, always.** Green, yellow, red. There's no customisable safeword: red is the word, and it's the same for everyone, so it's never forgotten or mistyped.
  - **Red** stops whatever it's said in at once: a session, a corner, a count. Nothing overrides it. It's never held against you, and what it stopped is never owed later.
  - **Yellow** pauses and asks what's wrong, with a way to put it right.
  - In a session, a red button is always on screen, and your Dom/me asks your colour every few strokes.
  - Out of a session, red is there too: it pauses everything (rules, consequences, notifications) until you say green.
- **Never when impaired or ill.** No discipline is given while you're impaired or ill.
  - **Impaired**: what's owed waits until you're sober. It isn't let go, so being impaired is never a way out; and the wait adds nothing to it.
  - **Ill**: what was broken because you were ill is forgiven; attitude isn't, and waits until you're well. How long you're ill decides the rest (*When you're ill*, below).
- **Aftercare always**, after every consequence but a warning.
- **Never abandoned.** Your Dom/me's warmth for you doesn't drop when you fall short; disappointment is about what you did, and owning up or putting it right clears it.
- **Private and discreet.** The save stays on the device. Notifications never name an implement or a consequence: the lock screen only ever says something like "You have an appointment."

## Rules, catching and honesty

Subbi's world decides when a sub breaks a rule. Dommi can't decide that for you, so it finds out:
- **In the act.** A focus session left for more than ten seconds; a check-in not made by its time.
- **Evidence.** A deadline passed with nothing logged. A spot check, now and then: "Show me your desk." The photo stays on the device.
- **Confession.** The bedtime debrief: "Anything to tell me about today?" Owned up when asked, a breach is lighter (−0.3); owned up unprompted, lighter still (−0.5), as in Subbi.
- **Lies.** Saying there was nothing, and then it shows, is a breach of *Tell the truth*. So is saying you did a consequence you didn't. Owning up is always the cheaper way.

**Task rules and conduct rules.** Every rule is one or the other:
- **Task rules** are things to do: the check-in, a focus block, bedtime, screens off, a tidy space.
- **Conduct rules** are how you behave: no back-talk, *Tell the truth*, and *Play fair*. They're always in force.

Kept rules are shown, as in Subbi: in the summary when you come back, in your Dom/me's praise just after one is kept, and in runs said back to you ("Five nights in bed on time. I'm counting.").

## When you're ill

You tell your Dom/me you're ill (from the check-in, or any time), and they turn to looking after you: have you eaten, had some water, rested. No discipline is given while you're ill. What happens to a breach depends on what rule it broke and how long you're ill:
- **A task rule broken while you're ill** is forgiven: it's likely down to being ill. It doesn't go on the list, and it doesn't break a run. In the terms, any task rule can be set to hold even when you're ill.
- **A conduct rule broken while you're ill** is not: illness is no excuse for attitude. It goes on the list and waits until you're well, and it's answered then, in full.
- **Owed from before you fell ill**, it waits too, through up to a week of illness. Past a week, it's let go.
- **Waited longer than a week**, attitude from while you were ill isn't dropped: it's answered with a warning instead. Your Dom/me still names it ("You were rude to me on Tuesday. Ill or not, that's not on.").
- **Well again** is when you say so, and a readiness check agrees. What's waiting is answered from then.
- **Saying you're ill when you're not** breaks *Tell the truth*.

## Focus, together

Subbi's *Together, for a while*, with your Dom/me in the sub's place. They set a block (15, 25 or 45 minutes, or an hour) or you ask for one. The screen is kept on (the Screen Wake Lock API). Leaving the app for more than ten seconds ends it, and what you stayed for counts for its share. A focus block that's one of your rules is kept by staying the length, and broken by leaving it.

## Discipline

### The scale

Subbi's `js/discipline.js`, unchanged:
- **How serious a breach is.** The rule's own weight; +0.6 on purpose; +0.2 for each time it's been broken in the last week, up to +0.6; broken again within a day of being dealt with for it, at least a step (0.5) past what it was dealt with. Owning up lowers it, as above.
- **Several at once.** The most serious, and a third of each of the others, capped at 3.3.

**Answered together, in turn.** Everything owed is answered in one sitting, not separately: a charge at a time, in the order they happened. Each charge (a rule, and how many times) is named and given its share of the whole, in proportion to how serious it is: "First eight for your check-in, then fourteen for bedtime." Lines are written for each in turn; the corner and a focus block say when one's done and the next begins; in a spanking there's a pause and your colour between each. Back-talk when you're told is added to the same sitting, never left for another day: more of the same consequence (the same implement, and no less of it), or, if that can't hold more, a heavier kind your terms allow. Never past your range.
- **What a consequence weighs.** A warning 0.5, lines 1.0, corner time 1.3, an early night 1.6, privileges lost 2.0, and a spanking 1.6, plus what the implement adds, plus how far it takes you.
- **Whether it fits.** Within 0.7 either way is fair.

Lines are typed in the app and checked. Corner time is timed with the phone down. An early night is kept by a bedtime check-in. Privileges are on your honour, and *Tell the truth* covers them.

### Opting in

Instructed discipline is off until you turn it on in the terms. There, as in Subbi, you agree what your Dom/me may give you, and nothing outside it can be given:
- which consequences (and the spanking as one of them);
- your implements and your positions (below);
- bare, if your Dom/me says so, or always over your underwear. Bottoms are always out of the way, so there's only ever one layer, or none;
- how far a correction should take you: *make it sting*, *make it real*, or *to the edge*;
- what's agreed now, and what's agreed for later, once there's trust.

### Your implements: the run-through

Not everyone has a paddle. At setup your Dom/me asks what you have, in this order. Anything suggested can be turned down, and is then left out: it's never suggested again unless you add it yourself.

1. **Your hand.** Always there. It's what everything else is measured against.
2. **Real paddles.** "Do you have any paddles?" For each: wooden, leather (supple or solid), or plastic, and a nickname.
3. **A chopping board with a handle.** Only asked about if you have no paddles. Wooden or plastic. Glass, stone and marble are refused.
4. **A flat-backed hairbrush.** Wooden or plastic.
5. **A clothes hanger.** It feels like a cane. Wire or plastic. Wooden ones are refused.
6. **A belt**, if you have one. Always doubled, with the buckle in your fist.

**Nicknames.** Every paddle has a nickname, so your Dom/me can name the one they want ("Fetch Bramble."). Anything else can have one too.

**Something new.** You can tell your Dom/me about an implement you've bought at any time, from your implements sheet: what it is, what it's made of, and its nickname. They calibrate it then, or mark it *to calibrate* and ask at your earliest free moment (not during work, not while you're tender, and not while you're impaired or ill). It can't be used until it's calibrated.

**Retiring one.** A cracked plastic hanger, a splintered brush or board: you can retire anything, at any time, and your Dom/me asks you to check it before its first use each day.

### Calibration

Every implement is calibrated before it's used, and can be calibrated again whenever you like. A test is short, and it's warmed up first, as every session is.

**Bare and over underwear.** Each implement is calibrated each way your terms allow: bare, over your underwear, or both. If both are agreed, there's a test for each, over underwear first. Underwear takes a little of it, and how much is measured for each implement, in place of Subbi's fixed figure (`CUSHION`). It doesn't reach the upper thighs, so they're calibrated bare either way. If you agree to the other way later, every implement is marked *to calibrate* for it, as a new one is.

A test:
1. **Warm up** with your hand.
2. **The reference:** three with your hand at Firm, the same way (bare or over underwear). Your bare hand is the yardstick when bare is agreed, and your hand over underwear counts as Subbi's 0.88 of it, so a report against your hand over underwear is scaled to match.
3. **The implement:** three at Light, then three at Firm, on the same spot.
4. **Your report:**
   - **Sting**, 1 to 5: sharp and on the surface.
   - **Thud**, 1 to 5: deep, and felt after.
   - **Weight against your hand** at Firm: lighter, about the same, heavier, much heavier, or far heavier.
5. **Later:** the marks after ten minutes, and the next day how long it stayed tender. These tune the marks model for that implement.

Your colours work in calibration as anywhere else. A yellow ends the test where it is; a red ends it and sets that implement's ceiling lower.

What the report gives the engine, in Subbi's terms:

| Your report | In the engine |
|---|---|
| Weight against your hand | How much one counted stroke weighs against a hand smack (Subbi's `COUNTED`: lighter 0.75, about the same 1, heavier 1.6, much heavier 2.4, far heavier 3.8, the last two Subbi's paddle and belt), and what the implement adds to a spanking's weight (Subbi's `IMPL`: 0 up to about the same, 0.3 heavier, 0.5 above). |
| Sting | Marks on the surface that fade sooner; your colour asked sooner; smaller counts at the top. |
| Thud | Deeper marks and longer tender (Subbi's `TENDER_AFTER`); more warm-up first; a longer rest before the next. |
| Weight and sting together | When it's available (below). |

**When each is available**, after Subbi's trust gates:
- **From the start:** anything lighter than, about the same as, or heavier than your hand, with sting under 5.
- **Once there's trust** (Subbi's paddle gate: a fortnight together, three sessions seen through without red): much heavier.
- **Once there's more** (Subbi's belt gate: four weeks, six sessions, and a fortnight on from the first): far heavier, or sting 5. The hanger and the belt are usually here.
- When one's ready, your Dom/me raises it, and you say yes or not yet. A red with it sends it back to later.

**Handling, said in the instruction each time:**
- **The hanger.** Held by the hook, struck with the straight bar along the bottom, never the hook end. A wire one is very stingy and can welt: counts are kept small, and it starts at Light.
- **The chopping board.** Lands flat, never on its edge.
- **The belt.** Doubled, the buckle in your fist, the end kept from wrapping round your hip.
- **The hanger and the belt** go to the cheeks and sit spots only, never the thighs.

### Your positions

Not everyone's sofa arm can be reached or will hold them. At setup your Dom/me asks which you can use; each can be turned down:
- **Over the arm of the sofa**, bent over it, if it holds you.
- **Kneeling over the sofa**: kneeling on the floor, your chest down on the seat.
- **Over the bed**: bent over its edge, or kneeling at its side.
- **Lying flat**, face down, on the sofa or the bed.
- **Bent over the table**, or **at the worktop** (Subbi's `table` and `worktop`).

Your Dom/me only picks positions you said you have, and only those that leave room for the implement they've chosen: the belt and the hanger need room to swing.

### An instructed session

- **Ready first.** Before any session, your Dom/me asks:
  - Have you had anything to drink, or taken anything, in the last few hours? Any yes is impaired: it waits.
  - Are you well?
  - What's your colour?
  - Are you somewhere private, with time to yourself?
  - And Dommi already knows if you're still tender (below).
- **The instruction.** The implement (by nickname), the position, bare or over your underwear, the area (cheek, sit spot or upper thighs), how many, and how hard. "Bramble. Bottoms out of the way, underwear down. Kneeling over the sofa. Twelve, counted, Firm. Tell me when you're in position."
- **Warm up first, always**, with your hand. Subbi's warm-up: Steady and Firm from the start; the brush from halfway warm; much heavier, from three-quarters.
- **Two ways it's given:**
  - **Timed**, for the hand: "Thirty seconds. Steady. Both sides." Paced by Subbi's smack sounds, as a metronome.
  - **Counted**, one at a time: you give it, then tap to count it. There's no microphone: the count is always yours to tap. A count missed can be called ("That one's again."), but only so many times in a session.
- **Your colour** is asked every few strokes, and yellow pauses it, with what would put it right: slower, lighter, back to your hand, or a breather. Red ends it.
- **The end.** Your Dom/me says it's done, then a marks check, then aftercare.

### Tailored to you

- **Your range.** The terms set how far a correction should take you. Your Dom/me picks within that, by what fits, and never past it.
- **Learning.** A yellow lowers what's asked of that implement next time; sessions seen through green slowly raise it. "Not today" sets one aside for the day, as Subbi's subs go off one now and then.
- **Was that fair?** Out of character after each correction. "Too much" counts as Subbi's *harsh*, and lowers what your Dom/me gives you for the same again.

### Marks and recovery

Subbi's marks model, from what you report:
- **The marks check.** After a session: none, pink, red, raised, bruised, or the skin broken. A photo is optional, and stays on the device.
- **Fading.** The model says when they'll have faded and when you'll stop being tender, by the implement's calibration, and aftercare tells you to put cream on.
- **Tender.** Marks left pink or more (Subbi's 0.25) are tender, and no impact is given while they are: your Dom/me picks something else from the list, or it waits a day.
- **Bruised or broken skin** means a longer rest, and a lower ceiling for that implement. Broken skin sets that implement aside until it's healed.

### Limits on how often, and no snowballing

- One impact session a day, at most.
- None within a day of a red.
- What's owed never piles up. Anything unanswered after a few days lapses, or becomes something lighter. Waiting while impaired or ill doesn't count towards this: that has rules of its own (above).
- Asking for one, to set guilt down (Thorn's guilt reason), is honoured when your colour is green. From a bad place, it's care and a talk instead.

### Aftercare

After every consequence but a warning: water, cream if there are marks, and your Dom/me answering the way you need: reassuring you, saying why it mattered, or asking how you are (Subbi's three). They learn which helps you.

## The serious talk

Subbi's sub can end the arrangement. Your Dom/me never does that to you. Instead, repeated misses, yellows or reds, or a list that keeps growing, bring them out of character for a serious talk: what's going on, whether the bar's too high, whether to pause. Put right, it goes on lighter.

## Starting again

Start again, from the menu, is saying goodbye, and your Dom/me says it that way: everything you've built goes with it. They ask if you'd rather start from scratch with them. If so, it's new terms with the same Dom/me. If not, they thank you for trusting them and wish you well, and you make someone new, from the creator; or, from its first page, you restore a backup instead. Either way, nothing is kept.

## Notifications

A web app can't alert you while it's closed on its own (Subbi's play notes say so), so Dommi's pages come through a small relay, by web push.
- **What the relay holds.** Your push subscription, and a list of times, each with an id that means nothing on its own. No account, no name, no rules, nothing you've done.
- **What it sends.** At each time it sends the id, and no more. Dommi's service worker turns that into the notification on the device, from what's kept there, so the relay never sees what a notification says.
- **What the lock screen says.** Your choice:
  - neutral ("You have an appointment.");
  - or your Dom/me's voice ("Bed. Now.").
  
  Either way it never names an implement or a consequence.
- **Kept in step.** When your rules or your Dom/me's plans change, the app sends the relay the next few days' times, in place of the old ones. Away, ill, impaired or red clears them until you're back.
- **On iPhone.** Push only works once Dommi is added to the Home Screen (iOS 16.4 and later). Setup walks you through adding it, and asks to send notifications from a tap, as Safari requires.
- **Without it.** If push isn't allowed or the relay can't be reached, Dommi still works: it catches up when you open it, as Subbi does.
- **Forgetting you.** Turning notifications off, or a subscription that stops working, drops it from the relay.

The relay is small: it stores the schedule, sends at the times, and holds the push keys. The service worker needs what it shows kept where it can read it (IndexedDB), as well as the save.

## Building it

A no-build PWA, like Subbi: plain scripts, each a global in the browser and a module in Node, tested with `node --test`.

Ported from Subbi, each with a line at the top saying so:
- unchanged: `js/rng.js`, `js/memory.js`, `js/talk.js`, `js/ui/pix.js`, `js/ui/figure.js`, `js/ui/sound.js` (its storage key aside), `tools/png.js` and the pixel font;
- after Subbi, turned round: the scale (`js/discipline.js`), the rules (`js/rules.js`), the line packs (`js/lines.js`), the marks (`js/marks.js`), the correction as an instructed session (`js/session.js`), the creator (`js/ui/setup.js`), the save (`js/save.js`), the service worker and the icons.

New: your Dom/me (`js/dom.js`), the day on your clock (`js/clock.js`), your implements and positions (`js/implements.js`), and the world that ties it together (`js/world.js`).

The harness (`tools/simulate.js`) plays simulated users against Dommi for weeks: diligent, flaky, all-or-nothing, overwhelmed, a fibber, a drinker and one who's often ill. It checks, at every spanking, that:
- nothing is given while red, impaired, ill or away, on tender or broken skin, within a day of a red, or twice in a day;
- nothing is given past your range, or with an implement behind a gate you haven't agreed;
- what's owed never builds up.

## Milestones

**The first slice** (built):
- Setup: the 18+ gate; the creator (woman or man, pronouns, a suggested or chosen name, their look and style, what you call each other); the terms: your rules, what they may give you, and, opted into, bare or over underwear, your range, the later gates, the implements run-through and your positions; the traffic lights.
- Home: your Dom/me and what they have to say, what's waiting for you, today's rules, and check in, focus, tell them, goodnight. Red and green from the top bar.
- Caught as time passes, with the app open or not. Owning up, any time or at bedtime. Ill, drinking, away, red: each does what the ground rules say.
- Being told, with yes, attitude (added to the same sitting), refusing or red. Everything owed answered together, a charge at a time. Lines, the corner, an extra focus block, an early night, and an instructed spanking: readiness, the warm-up, the count, your colour, yellow and what puts it right, red.
- Calibration, each way agreed. Marks and cream. Aftercare that learns what helps, and "was that fair?" that learns the scale.
- The serious talk; trust gates raised with your yes. Starting again as a goodbye: from scratch with them, or someone new.
- Your rules, terms, implements and positions from the menu. Backup and restore: from the menu, or from the first screen, before you've made anyone (on a new phone, say), or in place of someone new when you start again. A restore picks up from now: the time in between wasn't lived here, so nothing is caught for it. Works offline, and installs to the home screen.

**Next:**
- Notifications through the web push relay, once hosting is decided.
- The next day's tenderness check, to tune the marks model for each implement.
- A first check of each implement before its first use each day.
- Wording and pacing, from use.

## Open questions

- **Hosting.** As for Subbi: a host whose terms allow adult content, for the app and now the relay.
