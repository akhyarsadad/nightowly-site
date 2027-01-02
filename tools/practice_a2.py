"""Makes the A2 reading and listening tests' data from the app's own exam papers (akhyarsadad/dutchy):

    python3 tools/practice_a2.py ../dutchy      needs ffmpeg

Reads src/content/examsets/a2.json (paper a2-8, one of eight; only a part of it stands free on the web) and the recordings
in voices/a2, and writes site/content/dutchy/practice/a2-reading.json and a2-listening.json and one MP3 per clip in
site/dutchy/a2-listening-test/. The English (the question, and why) is written here; the Dutch is changed in the app first."""

import json
import subprocess
import sys
from pathlib import Path

APP = Path(sys.argv[1])
SITE = Path(__file__).resolve().parent.parent / "site"
DATA, SOUND = SITE / "content/dutchy/practice", SITE / "dutchy/a2-listening-test"

# Per text or clip, per question: the question in English, and why.
READING = {
    "r2": [("What does Lucas study?", "He writes: “ik studeer verpleegkunde”. Verpleegkunde is nursing. Geneeskunde is medicine."),
           ("What is important to Lucas?", "A kitchen of his own “hoeft niet” (isn’t needed). But he would like “een plek voor mijn fiets”, a place for his bike."),
           ("Where is Lucas often at the weekend?", "He is often with his parents (ouders), and they live in Arnhem. He is looking for a room in Nijmegen.")],
    "r1": [("What must Mrs De Jong do first?", "“Voordat wij een besluit nemen” means: before we decide. First she has to see a doctor of the GGD."),
           ("What does Mrs De Jong take with her to the appointment?", "She takes her ID and “een lijst van uw medicijnen”. She doesn’t have the parking card yet."),
           ("When does Mrs De Jong hear if she gets the card?", "“Na het onderzoek” is after the examination. The letter comes within four weeks of it. 9 October is the day of the appointment.")],
    "r4": [("You come back to the campsite at 23.30. Where do you put your car?", "The barrier (slagboom) closes at 23.00. After that you park “op de parkeerplaats bij de ingang”, at the entrance."),
           ("Where may your dog not come?", "Dogs are welcome on the campsite, on a lead. They may not go on the beach (het strand)."),
           ("What do you do with empty bottles?", "“Glas apart” means: keep glass separate from the other rubbish.")],
    "r7": [("How much money does the customer get back?", "“U krijgt € 34,95 terug.” The € 4,95 is for sending the parcel back, and the customer doesn’t get that back."),
           ("What does the customer pay?", "“De kosten voor het terugsturen” are the costs of sending it back. “Betaalt u zelf”: you pay them yourself.")],
    "r9": [("By what time must the newspapers be delivered?", "“Voor 7.00 uur” means before seven. Half zes (5.30) is when the papers arrive at your door."),
           ("What must the delivery person have?", "“Je hebt een fiets nodig”: you need a bike. You get the bag from them."),
           ("When does a delivery person not work?", "You work “van maandag tot en met zaterdag”, Saturday included. So Sunday is the free day.")],
}
LISTENING = {
    "l04": [("Where is the woman going tomorrow?", "She says: “ik ga morgen naar de kringloopwinkel”. That is a second-hand shop."),
            ("What must the neighbour do?", "“Zet ze maar vanavond bij mijn deur”: put them at my door tonight.")],
    "l06": [("What time does the last match start?", "“Niet om vier uur, maar om half vijf.” Half vijf is 4.30, halfway to five.")],
    "l07": [("Where does the father leave the gym bag?", "He wants to take it to the classroom, but she says: “Leg hem maar bij de conciërge”, the caretaker.")],
    "l08": [("Where is the job?", "The job is “in een magazijn in Venlo”. A magazijn is a warehouse. The employment agency is the one calling."),
            ("What must the listener do today?", "“Wilt u mij vandaag nog terugbellen?” means: would you call me back today? The work starts on Monday.")],
    "l10": [("What does delivery cost?", "“Bezorgen kost veertig euro.” Veertig is 40."),
            ("What does the man think of the delivery time?", "He says: “Drie weken? Dat is lang.” He thinks it is long.")],
    "l11": [("Why must you be careful tomorrow morning?", "It will freeze tonight, so the roads can be slippery: “glad”. It has nothing to do with being happy.")],
    "l13": [("Why doesn’t the man get his medicine?", "“Uw medicijnen zijn er nog niet”: they aren’t there yet."),
            ("When can the man come back?", "“Morgen na twaalf uur” is tomorrow after twelve, so tomorrow afternoon.")],
    "l15": [("Who can’t cross the bridge from Monday?", "The bridge is “dicht voor auto’s”, closed to cars. Cyclists and pedestrians can still cross.")],
    "l17": [("Why doesn’t the card work?", "“Uw abonnement is verlopen”: your membership has run out."),
            ("What does a membership cost?", "“Vijfendertig euro voor een jaar.” Vijfendertig is 35: in Dutch the five comes before the thirty.")],
}


def clip_id(text: str) -> str:
    """The name of a recording: src/engine/speech/clips.ts."""
    raw = text.encode("utf-16-le")
    def h(x):
        for i in range(0, len(raw), 2):
            x = (x ^ (raw[i] | raw[i + 1] << 8)) * 0x01000193 & 0xFFFFFFFF
        return x
    return f"{h(0x811C9DC5):08x}{h((0x01000193 ^ 0x9E3779B9) & 0xFFFFFFFF):08x}"


def questions(raw: list, english: list) -> list:
    assert len(raw) == len(english)
    return [dict(nl=q["q"], en=en, o=q["options"], a=q["answer"], why=why) for q, (en, why) in zip(raw, english)]


paper = next(s for s in json.loads((APP / "src/content/examsets/a2.json").read_text(encoding="utf-8"))["sets"] if s["id"] == "a2-8")
texts = {t["id"].split("-")[-1]: t for t in paper["lezen"]}
clips = {c["id"].split("-")[-1]: c for c in paper["luisteren"]}
reading = [dict(title=texts[k]["title"], text=texts[k]["tekst"], qs=questions(texts[k]["questions"], en)) for k, en in READING.items()]
listening = []
SOUND.mkdir(parents=True, exist_ok=True)
for n, (k, en) in enumerate(LISTENING.items(), 1):
    c = clips[k]
    files = [APP / "voices/a2" / f"{clip_id(' '.join(l['nl'].split()))}.mp3" for l in c["lines"]]
    # The lines one after another, half a second apart, as one file.
    args = [x for f in files for x in ("-i", str(f))]
    graph = "".join(f"[{i}:a]aresample=24000,apad=pad_dur={0.5 if i < len(files) - 1 else 0.2}[a{i}];" for i in range(len(files)))
    graph += "".join(f"[a{i}]" for i in range(len(files))) + f"concat=n={len(files)}:v=0:a=1[o]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args, "-filter_complex", graph, "-map", "[o]", "-ac", "1", "-b:a", "40k", "-map_metadata", "-1", str(SOUND / f"{n}.mp3")], check=True)
    listening.append(dict(intro=c["intro"], clip=f"{n}.mp3", lines=[[l["who"], l["nl"]] for l in c["lines"]], qs=questions(c["questions"], en)))
for name, data in (("a2-reading", reading), ("a2-listening", listening)):
    (DATA / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(name, len(data), "parts,", sum(len(x["qs"]) for x in data), "questions")
