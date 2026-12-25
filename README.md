# Death before breakfast
A cut-off house, a body, and a roomful of people with something to hide. You have until six in the morning. Every case is new, and every case can be solved by reasoning alone.

- **Play:** https://knoxdaviber.github.io/death-before-breakfast/ (phone or desktop; Share > Add to Home Screen gives the full screen).
- **Run it yourself:** `python3 server.py`, then open http://localhost:31415. Nothing to install. `--lan` lets others on your Wi-Fi join.
- **Together and Race** (up to six detectives) need that server. The web version sends you to [a copy on Render's free plan](https://death-before-breakfast.onrender.com/), which sleeps when nobody plays and takes up to a minute to wake. `render.yaml` sets one up.
- **Test:** `test/all.sh "engine=engine.html@800,600" "bot=play.html?mode=bot&sizes=5@1200,800" "net=play.html?mode=net&only=coop@1500,800" "phone=play.html?mode=phone&w=375&h=740@1200,800"` (needs Firefox, at most five at once).
- **Where things are:** `engine.js` builds a case and proves it can be solved, `text.js` is everything anybody says, `art.js` draws faces and rooms, `game.js` is the page.
