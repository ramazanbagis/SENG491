<div align="center">

# Vibra08

**Which vibration records should leave the machine first?**

![Project status](https://img.shields.io/badge/status-working_MVP-0F766E?style=flat-square)
![Standalone demo](https://img.shields.io/badge/demo-offline-1646DA?style=flat-square)
![Optional local model](https://img.shields.io/badge/local_Qwen-optional-7253BD?style=flat-square)
![University project](https://img.shields.io/badge/SENG_491%E2%80%93492-Group_08-334155?style=flat-square)

[Run the demo](#run-the-demo) · [Compare results](#compare-results) · [How it works](#how-it-works) · [Local Qwen](#local-qwen) · [Project files](#project-files)

</div>

---

**Eight alarms. One 576 kB limit. Two records the maintenance team needs.**

A machine changes load 7.4 seconds into a recording. The engineer wants the first alarm in the run and the first alarm after the change. In the sample data, those are **A** at 1.00 s and **G** at 7.75 s.

Maximizing the record count fits five waveforms and misses both targets. Vibra08’s **Rule + Cost** method keeps A and G, then fits two more complete waveforms by reusing samples they share. The four records take **552 kB**.

## Run the demo

Download or clone the project, then open [Vibra08_MVP.html](MVP/Vibra08_MVP.html) **locally** in Chrome or Safari. The standalone demo runs offline without a server, package installation or model.

1. Keep **S542 · Fixed Alarms** selected. Click **Sunumu oynat** for a guided tour, or go straight to **Comparison**.
2. Choose **576 kB** and open **Rule + Cost**. Follow the selection order **A → G → F → E**.
3. Drop the budget to **384 kB**. Both requested records still fit. At **192 kB**, only A remains.
4. Use **Onayla ve ZIP indir** to download the selected waveforms. **Deneyi sıfırla** restores the original experiment.

The interface uses Turkish instructions and English metric names. A [Turkish walkthrough](MVP/BASLA.md) covers all five screens.

## Compare results

The [S542 benchmark](MVP/Ornek_veri/S542_sonuclar.csv) uses the same eight synthetic alarms, the same **YG-2** maintenance request and the same **576 kB** budget for every method.

| Method | Selected alarms | Complete records | Target hits | Payload |
| :--- | :--- | ---: | ---: | ---: |
| Separate FIFO | A B C | 3 | 1/2 | 576 kB |
| Shared FIFO | A B C D | 4 | 1/2 | 504 kB |
| **Rule + Cost** | **A G F E** | **4** | **2/2** | **552 kB** |
| Max Records | B C D E F | 5 | 0/2 | 576 kB |
| Target First¹ | A E F G | 4 | 2/2 | 552 kB |

Both FIFO methods take alarms in time order and stop at the first record that exceeds the remaining budget. Sharing lets FIFO add D. Changing the selection order lets Rule + Cost reach G.

¹ Target First is an exhaustive reference that knows the requested IDs in advance. Rule + Cost derives them from the procedure and timestamps. These results describe one synthetic example. They do not measure Qwen accuracy or field performance.

## How it works

```mermaid
flowchart TD
    S["12 kHz vibration signal"] --> W["Two-second alarm records"]
    W --> B["Merge overlapping sample ranges"]
    R["Maintenance request"] --> P["Preset time rule"]
    R --> Q["Optional local Qwen ranking"]
    D["Retrieved procedures"] -.-> Q
    P --> C{"Choose complete records within budget"}
    Q --> C
    B --> C
    C --> V["Operator review"]
    V --> Z["Verified ZIP export"]
    classDef source fill:#eaf0ff,stroke:#4264c7,color:#142f6b
    classDef action fill:#dbf6ee,stroke:#168069,color:#104638
    class S,R,D source
    class C,Z action
```

Each alarm points to one second before the trigger and one second after it. At 12,000 samples per second and 8 bytes per sample, a complete record costs **192 kB** on its own. Overlapping records keep separate alarm IDs while sharing the underlying measurements.

### Why F costs only 72 kB

G covers **6.75–8.75 s**. F covers **6.00–8.00 s**. Once G is in the export, F adds only the first 0.75 seconds of its waveform. That is **0.75 × 12,000 × 8 = 72,000 bytes**.

| Selection step | New samples needed | Added cost | Running total |
| :--- | :--- | ---: | ---: |
| A · first alarm | 0.00–2.00 s | 192 kB | 192 kB |
| G · first after load change | 6.75–8.75 s | 192 kB | 384 kB |
| F · overlaps G | 6.00–6.75 s | 72 kB | 456 kB |
| E · overlaps F | 5.00–6.00 s | 96 kB | **552 kB** |

At each step, **Rule + Cost** considers only complete records that fit. It prioritizes the requested alarms, then the lowest additional byte cost, then the earliest trigger. It recalculates those costs after every selection.

> **Storage and export answer different questions.** Sharing samples across *all eight* alarms reduces storage from 1,536 to 1,032 kB, a 32.8% saving. The 576 kB limit applies to the selected waveform bytes in `samples.bin`. ZIP headers, metadata and network traffic are excluded. Here, 1 kB equals 1,000 bytes.

## Local Qwen

The default demo uses preset rules. For free-text requests, the optional Python bridge lets you test whether retrieving local procedure text helps Qwen rank the alarms.

<details>
<summary><strong>Run the same request with RAG off and on</strong></summary>

Start Ollama and run these commands from the project root with Python 3 installed. The first model download requires internet access.

```bash
ollama pull qwen3:1.7b
python3 MVP/qwen.py
```

For the smaller model, use `ollama pull qwen3:0.6b` and select that model in the interface.

1. In the page opened by the bridge, go to **RAG**. Keep the default **YG-2** request and click **Qwen testini aç**.
2. Click **İki koşulu çalıştır**. **RAG Off** omits the procedure text. **RAG On** adds locally retrieved passages.
3. Compare **Target Hits** for valid rankings. An empty or invalid ranking is reported separately. Stop the bridge with **Ctrl+C**.

Qwen proposes an order. The application checks that every alarm appears exactly once and enforces the byte limit. The evaluation targets stay out of the prompt.

</details>

## Project files

| Explore | Files |
| :--- | :--- |
| Requirements and design | [SRS v2.0](docs/Group08_SRS_v2.0.pdf) · [SDD v2.0](docs/Group08_SDD_v2.0.pdf) · [Requirements matrix](docs/Requirements.csv) |
| Reproduce the example | [Raw signal](MVP/Ornek_veri/S542_ham.csv) · [Alarm times](MVP/Ornek_veri/S542_alarmlar.csv) · [Results](MVP/Ornek_veri/S542_sonuclar.csv) |
| Inspect the implementation | [Selection engine](MVP/src/engine.js) · [Archive writer](MVP/src/archive.js) · [User interface](MVP/src/ui.js) · [Qwen bridge](MVP/qwen.py) |

<details>
<summary><strong>Build and test the MVP</strong></summary>

From the project root, use Python 3 and a current Node.js release.

```bash
cd MVP
python3 build.py
node tests/test.js
node tests/rule.js
python3 tests/bridge.py
```

The build combines the source files into one HTML file. The rule tests check **520 plans** across two signals, four requests and 65 budgets. The bridge test uses simulated Ollama responses. For browser interaction checks, install `jsdom` and run `node tests/ui.cjs` from the same directory.

The fixed S542 alarms make the comparison reproducible. To try the logistic regression detector on 512-sample windows, switch **Dataset** to **ML · Impulse Signal** or **ML · Normal Signal**.

Before export, the application reconstructs each selected waveform and compares its bytes with the source. The ZIP contains `samples.bin`, `events.json`, `alarmlar.csv` and `OKU.txt`. The MVP saves the archive locally and performs no remote transfer.

</details>

---

<div align="center">

**Çankaya University · Department of Software Engineering**  
SENG 491–492 Graduation Project · Group 08

Halil Alan · Ramazan Bağış · Muhammet Taha Yıldırım · Orkun Yiğit Tekin

**Academic advisor** · Asst. Prof. Dr. Niayesh Gharaei

</div>
