
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

/* =========================================
   FREE CHESS REVIEW
   PASSWORD: felixcheckmate
   Stockfish 19
   PGN UPLOAD + PASTE
   PLAYER USERNAMES + ELO + CLOCKS
   CAPS2-INSPIRED ACCURACY
   EVALUATION BAR + MATE DETECTION
   MOVE CLASSIFICATIONS
   BEST MOVE ARROW
========================================= */

/* =========================================
   1. PASSWORD PROTECTION
========================================= */

const REVIEW_PASSWORD = "felixcheckmate";

const passwordOverlay = document.createElement("div");

passwordOverlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 999999;
    background: #111827;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    font-family: Arial, sans-serif;
    box-sizing: border-box;
`;

const passwordCard = document.createElement("div");

passwordCard.style.cssText = `
    width: 100%;
    max-width: 380px;
    padding: 35px 25px;
    background: #1e293b;
    border: 1px solid #334155;
    border-radius: 16px;
    text-align: center;
    box-shadow: 0 15px 50px rgba(0,0,0,0.4);
    box-sizing: border-box;
`;

const lockIcon = document.createElement("div");
lockIcon.textContent = "♟";
lockIcon.style.cssText = `
    font-size: 48px;
    color: #60a5fa;
    margin-bottom: 12px;
`;

const passwordTitle = document.createElement("h1");
passwordTitle.textContent = "Free Chess Review";
passwordTitle.style.cssText = `
    color: #60a5fa;
    font-size: 25px;
    margin-bottom: 10px;
`;

const passwordDescription = document.createElement("p");
passwordDescription.textContent =
    "Enter your password to access Game Review.";
passwordDescription.style.cssText = `
    color: #cbd5e1;
    margin-bottom: 25px;
    font-size: 14px;
`;

const passwordInput = document.createElement("input");
passwordInput.type = "password";
passwordInput.placeholder = "Enter password";
passwordInput.autocomplete = "current-password";

passwordInput.style.cssText = `
    width: 100%;
    padding: 14px;
    border: 1px solid #475569;
    border-radius: 8px;
    background: #111827;
    color: white;
    font-size: 16px;
    outline: none;
    margin-bottom: 15px;
    box-sizing: border-box;
`;

const unlockButton = document.createElement("button");
unlockButton.textContent = "Unlock Game Review";
unlockButton.style.cssText = `
    width: 100%;
    padding: 14px;
    background: #2563eb;
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
`;

const passwordMessage = document.createElement("p");
passwordMessage.style.cssText = `
    color: #ef4444;
    font-size: 13px;
    margin-top: 15px;
    min-height: 18px;
`;

function unlockWebsite() {
    if (passwordInput.value === REVIEW_PASSWORD) {
        passwordOverlay.remove();
        document.body.style.overflow = "";
    } else {
        passwordMessage.textContent =
            "Incorrect password. Please try again.";
        passwordInput.value = "";
        passwordInput.focus();
    }
}

unlockButton.addEventListener("click", unlockWebsite);

passwordInput.addEventListener("keydown", event => {
    if (event.key === "Enter") unlockWebsite();
});

passwordCard.append(
    lockIcon,
    passwordTitle,
    passwordDescription,
    passwordInput,
    unlockButton,
    passwordMessage
);

passwordOverlay.appendChild(passwordCard);
document.body.appendChild(passwordOverlay);
document.body.style.overflow = "hidden";

/* =========================================
   2. WEBSITE ELEMENTS
========================================= */

const pgnFile = document.getElementById("pgnFile");
const analyzeBtn = document.getElementById("analyzeBtn");
const status = document.getElementById("status");
const evaluation = document.getElementById("evaluation");
const bestMove = document.getElementById("bestMove");
const moveList = document.getElementById("moveList");
const board = document.getElementById("board");

if (
    !pgnFile || !analyzeBtn || !status ||
    !evaluation || !bestMove || !moveList || !board
) {
    throw new Error(
        "A required HTML element is missing. Check index.html."
    );
}

let engine = null;
let engineReady = false;
let analysisRunning = false;
let activeRequest = null;

let positions = [];
let fens = [];
let moveResults = [];
let clockTimes = [];

let currentIndex = 0;
let bestMoveVisible = false;

/* =========================================
   3. PLAYER HEADERS
========================================= */

const boardContainer = board.parentElement;

boardContainer.style.display = "flex";
boardContainer.style.flexDirection = "column";
boardContainer.style.alignItems = "center";
boardContainer.style.width = "100%";

function createPlayerHeader(side) {
    const isBlack = side === "Black";

    const header = document.createElement("div");

    header.style.cssText = `
        display: flex;
        align-items: center;
        gap: 9px;
        width: 100%;
        max-width: 530px;
        min-height: 65px;
        padding: 5px 10px;
        margin: ${isBlack ? "0 0 7px" : "7px 0 0"};
        box-sizing: border-box;
    `;

    const avatar = document.createElement("div");

    avatar.style.cssText = `
        position: relative;
        flex: 0 0 40px;
        width: 40px;
        height: 40px;
        background: ${isBlack ? "#444444" : "#bfc4ca"};
        border-radius: 6px;
        overflow: hidden;
    `;

    const head = document.createElement("div");

    head.style.cssText = `
        position: absolute;
        width: 13px;
        height: 13px;
        top: 7px;
        left: 13.5px;
        border-radius: 50%;
        background: ${isBlack ? "#242424" : "#ffffff"};
    `;

    const shoulders = document.createElement("div");

    shoulders.style.cssText = `
        position: absolute;
        width: 27px;
        height: 16px;
        left: 6.5px;
        bottom: 3px;
        border-radius: 14px 14px 3px 3px;
        background: ${isBlack ? "#242424" : "#ffffff"};
    `;

    avatar.append(head, shoulders);

    const details = document.createElement("div");

    details.style.cssText = `
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
        flex: 1;
        gap: 3px;
    `;

    const name = document.createElement("div");
    name.textContent = side;

    name.style.cssText = `
        color: #ffffff;
        font-size: 15px;
        font-weight: 700;
        font-family: Arial, sans-serif;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
    `;

    const rating = document.createElement("div");

    rating.style.cssText = `
        color: #a1a1aa;
        font-size: 12px;
        font-family: Arial, sans-serif;
        min-height: 13px;
    `;

    const accuracy = document.createElement("div");

    accuracy.textContent = "Accuracy: --";

    accuracy.style.cssText = `
        color: #86c86e;
        font-size: 12px;
        font-weight: bold;
        font-family: Arial, sans-serif;
        min-height: 13px;
    `;

    const clock = document.createElement("div");

    clock.textContent = "--:--";

    clock.style.cssText = `
        flex: 0 0 auto;
        min-width: 65px;
        padding: 8px 10px;
        text-align: center;
        border-radius: 5px;
        background: ${isBlack ? "#414141" : "#f1f1f1"};
        color: ${isBlack ? "#ffffff" : "#222222"};
        font-family: Arial, sans-serif;
        font-size: 19px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
        box-sizing: border-box;
    `;

    details.append(name, rating, accuracy);
    header.append(avatar, details, clock);

    return {
        element: header,
        name,
        rating,
        accuracy,
        clock
    };
}

const blackPlayer = createPlayerHeader("Black");
const whitePlayer = createPlayerHeader("White");

function displayPlayers(headers = {}) {
    const whiteName = String(headers.White || "").trim();
    const blackName = String(headers.Black || "").trim();

    const whiteElo = String(headers.WhiteElo || "").trim();
    const blackElo = String(headers.BlackElo || "").trim();

    blackPlayer.name.textContent =
        blackName && blackName !== "?"
            ? blackName
            : "Black";

    whitePlayer.name.textContent =
        whiteName && whiteName !== "?"
            ? whiteName
            : "White";

    blackPlayer.rating.textContent =
        blackElo && blackElo !== "?"
            ? `${blackElo} Elo`
            : "";

    whitePlayer.rating.textContent =
        whiteElo && whiteElo !== "?"
            ? `${whiteElo} Elo`
            : "";

    blackPlayer.accuracy.textContent = "Accuracy: --";
    whitePlayer.accuracy.textContent = "Accuracy: --";

    updatePlayerClocks(currentIndex);
}

/* =========================================
   4. ACCURACY CALCULATION
========================================= */

// CAPS2-inspired approximation.
// This is NOT Chess.com's proprietary formula.

function calculateAccuracy(losses) {
    if (!losses.length) return null;

    const meanLoss =
        losses.reduce((sum, loss) => sum + loss, 0) /
        losses.length;

    const accuracy =
        100 * Math.exp(-2.2 * Math.sqrt(meanLoss));

    return Math.round(
        Math.max(0, Math.min(100, accuracy)) * 10
    ) / 10;
}

function updateAccuracyDisplay(whiteLosses, blackLosses) {
    const whiteAccuracy = calculateAccuracy(whiteLosses);
    const blackAccuracy = calculateAccuracy(blackLosses);

    whitePlayer.accuracy.textContent =
        whiteAccuracy === null
            ? "Accuracy: --"
            : `Accuracy: ${whiteAccuracy.toFixed(1)}%`;

    blackPlayer.accuracy.textContent =
        blackAccuracy === null
            ? "Accuracy: --"
            : `Accuracy: ${blackAccuracy.toFixed(1)}%`;

    whitePlayer.accuracy.title =
        "Estimated accuracy based on expected-points loss";

    blackPlayer.accuracy.title =
        "Estimated accuracy based on expected-points loss";
}

/* =========================================
   5. EVALUATION BAR
========================================= */

const boardRow = document.createElement("div");

boardRow.style.cssText = `
    display: flex;
    align-items: stretch;
    justify-content: center;
    gap: 8px;
    width: 100%;
    max-width: 530px;
    margin: 0 auto;
`;

const evaluationColumn = document.createElement("div");

evaluationColumn.style.cssText = `
    width: 28px;
    flex: 0 0 28px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    align-self: stretch;
`;

const blackLabel = document.createElement("span");
blackLabel.textContent = "B";

blackLabel.style.cssText = `
    color: #64748b;
    font-size: 10px;
    font-weight: bold;
`;

const evaluationTrack = document.createElement("div");

evaluationTrack.style.cssText = `
    position: relative;
    width: 22px;
    flex: 1;
    min-height: 100px;
    background: #171717;
    border: 1px solid #64748b;
    border-radius: 4px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0,0,0,0.35);
`;

const whiteFill = document.createElement("div");

whiteFill.style.cssText = `
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 50%;
    background: #f8fafc;
    transition: height 0.35s ease;
`;

const centerLine = document.createElement("div");

centerLine.style.cssText = `
    position: absolute;
    top: 50%;
    left: 0;
    width: 100%;
    height: 1px;
    background: #64748b;
    z-index: 2;
`;

const barValue = document.createElement("span");

barValue.style.cssText = `
    position: absolute;
    left: 50%;
    bottom: 5px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2px 3px;
    min-width: 27px;
    white-space: nowrap;
    background: rgba(255,255,255,0.88);
    color: #171717;
    border-radius: 3px;
    font-family: Arial, sans-serif;
    font-size: 11px;
    font-weight: 900;
    line-height: 1.2;
    z-index: 5;
    pointer-events: none;
`;

evaluationTrack.append(
    whiteFill,
    centerLine,
    barValue
);

const whiteLabel = document.createElement("span");
whiteLabel.textContent = "W";

whiteLabel.style.cssText = `
    color: #f8fafc;
    font-size: 10px;
    font-weight: bold;
`;

evaluationColumn.append(
    blackLabel,
    evaluationTrack,
    whiteLabel
);

Object.assign(board.style, {
    flex: "1 1 0",
    width: "calc(100% - 36px)",
    maxWidth: "500px",
    minWidth: "0",
    aspectRatio: "1 / 1"
});

/* =========================================
   6. FIXED BOARD LAYOUT
========================================= */

boardContainer.insertBefore(
    blackPlayer.element,
    board
);

boardContainer.insertBefore(
    boardRow,
    board
);

boardRow.append(
    evaluationColumn,
    board
);

boardContainer.insertBefore(
    whitePlayer.element,
    boardRow.nextSibling
);

/* =========================================
   7. PGN PASTE BOX
========================================= */

const pgnPasteWrapper = document.createElement("div");

pgnPasteWrapper.style.cssText = `
    width: 100%;
    margin: 20px auto;
`;

const pgnPasteLabel = document.createElement("label");

pgnPasteLabel.textContent = "Or paste your PGN here:";

pgnPasteLabel.style.cssText = `
    display: block;
    margin-bottom: 10px;
    color: #cbd5e1;
    font-weight: bold;
`;

const pgnPasteBox = document.createElement("textarea");

pgnPasteBox.id = "pgnPasteBox";

pgnPasteBox.placeholder =
    'Paste your PGN here...\n\n[White "Felix"]\n[Black "Opponent"]\n[WhiteElo "1200"]\n[BlackElo "1400"]\n\n1. e4 e5 2. Nf3 Nc6';

pgnPasteBox.rows = 8;
pgnPasteBox.spellcheck = false;

pgnPasteBox.style.cssText = `
    display: block;
    width: 100%;
    padding: 15px;
    background: #111827;
    color: #ffffff;
    border: 1px solid #475569;
    border-radius: 8px;
    font-size: 14px;
    font-family: monospace;
    resize: vertical;
    line-height: 1.6;
    box-sizing: border-box;
`;

pgnPasteWrapper.append(
    pgnPasteLabel,
    pgnPasteBox
);

pgnFile.insertAdjacentElement(
    "afterend",
    pgnPasteWrapper
);

/* =========================================
   8. CLASSIFICATIONS
========================================= */

const classifications = {
    BRILLIANT: {
        symbol: "!!",
        label: "Brilliant",
        color: "#16b8ad"
    },
    GREAT: {
        symbol: "!",
        label: "Great Move",
        color: "#5aa6d1"
    },
    BEST: {
        symbol: "★",
        label: "Best Move",
        color: "#8fca3d"
    },
    EXCELLENT: {
        symbol: "👍",
        label: "Excellent",
        color: "#8fca3d"
    },
    GOOD: {
        symbol: "✓",
        label: "Good",
        color: "#9bc49b"
    },
    BOOK: {
        symbol: "📖",
        label: "Book",
        color: "#b99a78"
    },
    INACCURACY: {
        symbol: "?!",
        label: "Inaccuracy",
        color: "#f0bd28"
    },
    MISTAKE: {
        symbol: "?",
        label: "Mistake",
        color: "#ed8b22"
    },
    MISS: {
        symbol: "✕",
        label: "Miss",
        color: "#e65b5b"
    },
    BLUNDER: {
        symbol: "??",
        label: "Blunder",
        color: "#d92f3b"
    },
    START: {
        symbol: "",
        label: "Starting Position",
        color: "#8b929e"
    }
};

/* =========================================
   9. EXPECTED POINTS
========================================= */

function expectedPoints(score) {
    const boundedScore = Math.max(
        -10,
        Math.min(10, score)
    );

    return 1 / (
        1 + Math.exp(-1.1 * boundedScore)
    );
}

function formatEvaluation(score, mate = null) {
    if (mate !== null && mate !== undefined) {
        return (mate < 0 ? "-" : "") +
            "M" + Math.abs(mate);
    }

    if (Math.abs(score) < 0.05) return "0.0";

    return (score < 0 ? "-" : "") +
        Math.abs(score).toFixed(1);
}

function updateEvaluationBar(score = 0, mate = null) {
    const isMate =
        mate !== null && mate !== undefined;

    const whiteWinning = isMate
        ? mate >= 0
        : score >= 0;

    if (isMate) {
        whiteFill.style.height =
            whiteWinning ? "100%" : "0%";
    } else {
        whiteFill.style.height =
            expectedPoints(score) * 100 + "%";
    }

    barValue.textContent =
        formatEvaluation(score, mate);

    if (isMate || Math.abs(score) >= 0.05) {
        if (whiteWinning) {
            barValue.style.bottom = "5px";
            barValue.style.top = "auto";
            barValue.style.transform = "translateX(-50%)";
            barValue.style.background = "rgba(255,255,255,0.88)";
            barValue.style.color = "#171717";
        } else {
            barValue.style.top = "5px";
            barValue.style.bottom = "auto";
            barValue.style.transform = "translateX(-50%)";
            barValue.style.background = "rgba(23,23,23,0.90)";
            barValue.style.color = "#ffffff";
        }
    } else {
        barValue.style.top = "50%";
        barValue.style.bottom = "auto";
        barValue.style.transform = "translate(-50%, -50%)";
        barValue.style.background = "#64748b";
        barValue.style.color = "#ffffff";
    }

    evaluationTrack.title =
        isMate
            ? "Forced mate: " + formatEvaluation(score, mate)
            : "Evaluation: " + formatEvaluation(score);
}

/* =========================================
   10. UCI HELPERS
========================================= */

function isValidUci(uci) {
    return typeof uci === "string" &&
        /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci);
}

function formatUciMove(uci) {
    if (!isValidUci(uci)) {
        return "No legal move available";
    }

    const from = uci.substring(0, 2);
    const to = uci.substring(2, 4);
    const promotion = uci.substring(4);

    return `${from} → ${to}` +
        (promotion ? ` = ${promotion.toUpperCase()}` : "");
}

/* =========================================
   11. STOCKFISH ENGINE
========================================= */

function startEngine() {
    try {
        engine = new Worker(
            "./stockfish-19-lite-single.js"
        );

        engine.onmessage = function(event) {
            const message = String(event.data);

            if (message === "uciok") {
                engine.postMessage("isready");
            }

            if (message === "readyok") {
                engineReady = true;
                status.textContent = "Stockfish 19 is ready!";
            }

            if (
                activeRequest &&
                message.startsWith("info ")
            ) {
                const depthMatch = message.match(
                    /\bdepth\s+(\d+)/
                );

                const depth = depthMatch
                    ? Number(depthMatch[1])
                    : 0;

                if (depth >= activeRequest.depth) {
                    const cp = message.match(
                        /score cp (-?\d+)/
                    );

                    const mate = message.match(
                        /score mate (-?\d+)/
                    );

                    if (cp) {
                        activeRequest.score =
                            Number(cp[1]) / 100;

                        activeRequest.mate = null;
                        activeRequest.depth = depth;
                    }

                    if (mate) {
                        activeRequest.mate =
                            Number(mate[1]);

                        activeRequest.score =
                            Number(mate[1]) >= 0 ? 100 : -100;

                        activeRequest.depth = depth;
                    }
                }
            }

            if (
                activeRequest &&
                message.startsWith("bestmove ")
            ) {
                const request = activeRequest;
                activeRequest = null;

                request.resolve({
                    score: request.score,
                    mate: request.mate,
                    bestMove: message.split(" ")[1]
                });
            }
        };

        engine.onerror = function(error) {
            engineReady = false;
            status.textContent = "Stockfish failed to load.";
            console.error(error);
        };

        engine.postMessage("uci");
    } catch (error) {
        status.textContent = "Could not start Stockfish.";
        console.error(error);
    }
}

/* =========================================
   12. POSITION ANALYSIS
========================================= */

function evaluatePosition(fen) {
    return new Promise((resolve, reject) => {
        if (!engine || !engineReady) {
            reject(new Error("Stockfish is not ready."));
            return;
        }

        if (activeRequest) {
            reject(new Error("Stockfish is busy."));
            return;
        }

        activeRequest = {
            resolve,
            reject,
            score: 0,
            mate: null,
            depth: -1
        };

        engine.postMessage("position fen " + fen);
        engine.postMessage("go depth 10");
    });
}

function whiteScore(score, fen) {
    return fen.split(" ")[1] === "w"
        ? score
        : -score;
}

function whiteMate(mate, fen) {
    if (mate === null || mate === undefined) {
        return null;
    }

    return fen.split(" ")[1] === "w"
        ? mate
        : -mate;
}

/* =========================================
   13. OPENING DATABASE
========================================= */

async function checkBookMove(fen, playedUci) {
    try {
        const params = new URLSearchParams({
            fen,
            moves: "20",
            topGames: "0"
        });

        const response = await fetch(
            "https://explorer.lichess.ovh/masters?" +
            params.toString()
        );

        if (!response.ok) {
            throw new Error("Opening database unavailable.");
        }

        const data = await response.json();

        if (!Array.isArray(data.moves)) return false;

        return data.moves.some(move =>
            move.uci === playedUci
        );
    } catch (error) {
        console.warn("Opening database error:", error);
        return false;
    }
}

/* =========================================
   14. CLOCK HELPERS
========================================= */

function parseClockSeconds(comment) {
    const match = String(comment || "").match(
        /\[%clk\s+(\d+(?::\d+){0,2}(?:\.\d+)?)\s*\]/i
    );

    if (!match) return null;

    const parts = match[1].split(":").map(Number);
    let seconds;

    if (parts.length === 3) {
        seconds =
            parts[0] * 3600 +
            parts[1] * 60 +
            parts[2];
    } else if (parts.length === 2) {
        seconds = parts[0] * 60 + parts[1];
    } else {
        seconds = parts[0];
    }

    return Number.isFinite(seconds) ? seconds : null;
}

function formatClock(seconds) {
    if (seconds === null || seconds === undefined) {
        return "--:--";
    }

    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;

    if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function buildClockHistory(chess) {
    clockTimes = Array.from(
        { length: fens.length },
        () => ({
            white: null,
            black: null
        })
    );

    let comments = [];

    try {
        if (typeof chess.getComments === "function") {
            comments = chess.getComments();
        }
    } catch (error) {
        console.warn("Could not read PGN clock comments.", error);
    }

    const clockByFen = new Map();

    for (const item of comments) {
        const seconds = parseClockSeconds(item.comment);

        if (seconds !== null && item.fen) {
            clockByFen.set(item.fen, seconds);
        }
    }

    for (let i = 1; i < fens.length; i++) {
        const previous = clockTimes[i - 1];

        const current = {
            white: previous.white,
            black: previous.black
        };

        const seconds = clockByFen.get(fens[i]);

        if (seconds !== undefined) {
            const movingColor = positions[i - 1].color;

            if (movingColor === "w") {
                current.white = seconds;
            } else {
                current.black = seconds;
            }
        }

        clockTimes[i] = current;
    }
}

function updatePlayerClocks(index) {
    const clocks = clockTimes[index] || {
        white: null,
        black: null
    };

    whitePlayer.clock.textContent =
        formatClock(clocks.white);

    blackPlayer.clock.textContent =
        formatClock(clocks.black);
}

/* =========================================
   15. BRILLIANT MOVE DETECTION
========================================= */

function isPotentialSacrifice(fen, playedMove) {
    if (!["n", "b", "r", "q"].includes(playedMove.piece)) {
        return false;
    }

    try {
        const after = new Chess(fen);

        after.move({
            from: playedMove.from,
            to: playedMove.to,
            promotion: playedMove.promotion
        });

        const opponentMoves = after.moves({
            verbose: true
        });

        return opponentMoves.some(move =>
            move.to === playedMove.to &&
            Boolean(move.captured)
        );
    } catch (error) {
        return false;
    }
}

/* =========================================
   16. MOVE CLASSIFICATIONS
========================================= */

function classifyMove({
    loss,
    isBook,
    isBest,
    brilliant,
    great,
    missedWin
}) {
    if (isBook) return "BOOK";
    if (brilliant) return "BRILLIANT";
    if (missedWin) return "MISS";
    if (isBest) return "BEST";
    if (great) return "GREAT";

    if (loss <= 0.02) return "EXCELLENT";
    if (loss <= 0.05) return "GOOD";
    if (loss <= 0.10) return "INACCURACY";
    if (loss <= 0.20) return "MISTAKE";

    return "BLUNDER";
}

/* =========================================
   17. BEST MOVE ARROW
========================================= */

function drawBestMoveArrow(uci) {
    if (!isValidUci(uci)) return;

    const from = uci.substring(0, 2);
    const to = uci.substring(2, 4);
    const files = "abcdefgh";

    const fromCol = files.indexOf(from[0]);
    const fromRow = 8 - Number(from[1]);
    const toCol = files.indexOf(to[0]);
    const toRow = 8 - Number(to[1]);

    const x1 = fromCol * 100 + 50;
    const y1 = fromRow * 100 + 50;
    const x2 = toCol * 100 + 50;
    const y2 = toRow * 100 + 50;

    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.hypot(dx, dy);

    if (distance === 0) return;

    const startX = x1 + dx / distance * 25;
    const startY = y1 + dy / distance * 25;
    const endX = x2 - dx / distance * 34;
    const endY = y2 - dy / distance * 34;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");

    svg.setAttribute("viewBox", "0 0 800 800");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");

    svg.style.cssText = `
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        z-index: 10;
        pointer-events: none;
    `;

    const defs = document.createElementNS(svgNS, "defs");
    const marker = document.createElementNS(svgNS, "marker");

    marker.setAttribute("id", "bestMoveArrowHead");
    marker.setAttribute("markerWidth", "8");
    marker.setAttribute("markerHeight", "8");
    marker.setAttribute("refX", "5");
    marker.setAttribute("refY", "5");
    marker.setAttribute("orient", "auto");
    marker.setAttribute("viewBox", "0 0 10 10");

    const arrowHead = document.createElementNS(svgNS, "path");

    arrowHead.setAttribute("d", "M 0 0 L 10 5 L 0 10 z");
    arrowHead.setAttribute("fill", "#16a34a");

    marker.appendChild(arrowHead);
    defs.appendChild(marker);
    svg.appendChild(defs);

    [from, to].forEach(squareName => {
        const col = files.indexOf(squareName[0]);
        const row = 8 - Number(squareName[1]);

        const rect = document.createElementNS(svgNS, "rect");

        rect.setAttribute("x", col * 100 + 5);
        rect.setAttribute("y", row * 100 + 5);
        rect.setAttribute("width", 90);
        rect.setAttribute("height", 90);
        rect.setAttribute("rx", 9);
        rect.setAttribute("fill", "#22c55e");
        rect.setAttribute("opacity", "0.20");

        svg.appendChild(rect);
    });

    const line = document.createElementNS(svgNS, "line");

    line.setAttribute("x1", startX);
    line.setAttribute("y1", startY);
    line.setAttribute("x2", endX);
    line.setAttribute("y2", endY);
    line.setAttribute("stroke", "#16a34a");
    line.setAttribute("stroke-width", "14");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("marker-end", "url(#bestMoveArrowHead)");

    svg.appendChild(line);
    board.appendChild(svg);
}

/* =========================================
   18. DRAW CHESSBOARD
========================================= */

function drawBoard(chess, moveIndex = currentIndex) {
    board.innerHTML = "";
    board.style.position = "relative";

    const position = chess.board();

    const lastMove = moveIndex > 0
        ? positions[moveIndex - 1]
        : null;

    const lastResult = moveIndex > 0
        ? moveResults[moveIndex]
        : null;

    const lastClassification = lastResult
        ? classifications[lastResult.classification]
        : null;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {

            const square = document.createElement("div");

            square.className =
                "square " +
                ((row + col) % 2 === 0 ? "light" : "dark");

            const piece = position[row][col];

            const squareName =
                "abcdefgh"[col] + (8 - row);

            if (piece) {
                const img = document.createElement("img");

                const color =
                    piece.color === "w" ? "w" : "b";

                const type = {
                    k: "K",
                    q: "Q",
                    r: "R",
                    b: "B",
                    n: "N",
                    p: "P"
                }[piece.type];

                img.src =
                    `https://lichess1.org/assets/piece/cburnett/${color}${type}.svg`;

                img.alt =
                    `${color === "w" ? "White" : "Black"} ${piece.type}`;

                img.className = "piece-image";
                img.draggable = false;

                square.appendChild(img);
            }

            // Badge beside the moved piece.

            if (
                lastMove &&
                lastClassification &&
                lastClassification.symbol &&
                squareName === lastMove.to
            ) {
                const badge = document.createElement("span");

                badge.className = "move-evaluation-badge";
                badge.textContent = lastClassification.symbol;
                badge.title = lastClassification.label;

                Object.assign(badge.style, {
                    position: "absolute",
                    top: "2px",
                    right: "2px",
                    width: "23px",
                    height: "23px",
                    minWidth: "23px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: lastClassification.color,
                    color: "#ffffff",
                    border: "2px solid rgba(255,255,255,0.95)",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.55)",
                    fontFamily: "Arial, sans-serif",
                    fontSize: lastClassification.symbol.length > 1 ? "10px" : "13px",
                    fontWeight: "900",
                    lineHeight: "1",
                    zIndex: "5",
                    pointerEvents: "none",
                    boxSizing: "border-box"
                });

                square.appendChild(badge);
            }

            if (col === 0) {
                const rank = document.createElement("span");

                rank.className = "square-coordinate";
                rank.textContent = 8 - row;

                square.appendChild(rank);
            }

            if (row === 7) {
                const file = document.createElement("span");

                file.className = "square-coordinate";
                file.textContent = "abcdefgh"[col];

                square.appendChild(file);
            }

            board.appendChild(square);
        }
    }

    if (
        bestMoveVisible &&
        moveResults[moveIndex] &&
        isValidUci(moveResults[moveIndex].bestMove)
    ) {
        drawBestMoveArrow(moveResults[moveIndex].bestMove);
    }
}

/* =========================================
   19. BEST MOVE BUTTON
========================================= */

function toggleBestMove() {
    const result = moveResults[currentIndex];

    if (!result || !isValidUci(result.bestMove)) {
        status.textContent =
            "No legal best move is available.";
        return;
    }

    bestMoveVisible = !bestMoveVisible;

    drawBoard(
        new Chess(fens[currentIndex]),
        currentIndex
    );

    status.textContent = bestMoveVisible
        ? "Engine best move: " + formatUciMove(result.bestMove)
        : "Best move arrow hidden.";

    displayMoves();
}

/* =========================================
   20. SHOW POSITION
========================================= */

function showPosition(index) {
    if (index < 0 || index >= fens.length) return;

    currentIndex = index;
    bestMoveVisible = false;

    const chess = new Chess(fens[index]);

    drawBoard(chess, index);

    const result = moveResults[index];

    evaluation.textContent = result
        ? "Evaluation: " +
            formatEvaluation(result.score, result.mate)
        : "Evaluation: --";

    bestMove.textContent = result
        ? "Best Move: " + formatUciMove(result.bestMove)
        : "Best Move: --";

    updateEvaluationBar(
        result ? result.score : 0,
        result ? result.mate : null
    );

    updatePlayerClocks(index);

    status.textContent =
        index === 0
            ? "Starting position"
            : "Position after " + index + " moves";

    displayMoves();
}

/* =========================================
   21. DISPLAY MOVE LIST
========================================= */

function displayMoves() {
    moveList.innerHTML = "";

    if (!moveResults.length) {
        moveList.textContent =
            "Move list will appear here.";
        return;
    }

    const navigation = document.createElement("div");
    navigation.className = "move-navigation";

    const previous = document.createElement("button");
    previous.textContent = "← Previous";
    previous.disabled = currentIndex === 0;

    previous.onclick = () => {
        showPosition(currentIndex - 1);
    };

    const next = document.createElement("button");
    next.textContent = "Next →";
    next.disabled = currentIndex >= positions.length;

    next.onclick = () => {
        showPosition(currentIndex + 1);
    };

    const showBestButton = document.createElement("button");

    showBestButton.textContent =
        bestMoveVisible ? "Hide Best Move" : "Show Best Move";

    showBestButton.disabled =
        !moveResults[currentIndex] ||
        !isValidUci(moveResults[currentIndex].bestMove);

    showBestButton.onclick = toggleBestMove;

    navigation.append(previous, next, showBestButton);
    moveList.appendChild(navigation);

    const list = document.createElement("div");
    list.className = "move-classifications";

    moveResults.forEach((result, index) => {
        if (index === 0) return;

        const item = document.createElement("button");
        item.className = "move-item";

        const moveNumber = Math.ceil(index / 2);
        const side = index % 2 === 1 ? "." : "...";

        if (index === currentIndex) {
            item.classList.add("active-move");
        }

        const number = document.createElement("span");
        number.className = "move-number";
        number.textContent = `${moveNumber}${side}`;

        const notation = document.createElement("span");
        notation.className = "move-notation";
        notation.textContent = result.san;

        const classification =
            classifications[result.classification];

        const symbol = document.createElement("span");
        symbol.className = "move-symbol";
        symbol.textContent = classification.symbol;
        symbol.style.color = classification.color;
        symbol.title = classification.label;

        item.append(number, notation);

        if (classification.symbol) {
            item.appendChild(symbol);
        }

        item.title =
            `${result.san} — ${classification.label}` +
            ` (Expected-point loss: ${result.loss.toFixed(3)})`;

        item.onclick = () => showPosition(index);

        list.appendChild(item);
    });

    moveList.appendChild(list);
}

/* =========================================
   22. BUILD GAME POSITIONS
========================================= */

function buildGamePositions(chess) {
    positions = chess.history({
        verbose: true
    });

    const initialFen = chess.header().FEN;

    const replay = initialFen
        ? new Chess(initialFen)
        : new Chess();

    fens = [replay.fen()];

    for (const move of positions) {
        replay.move(move);
        fens.push(replay.fen());
    }
}

/* =========================================
   23. ACCURACY + GAME REVIEW
========================================= */

analyzeBtn.addEventListener("click", async function() {

    const file = pgnFile.files[0];
    const pastedPgn = pgnPasteBox.value.trim();

    if (!pastedPgn && !file) {
        status.textContent =
            "Please upload a PGN file or paste your PGN.";
        return;
    }

    if (!engineReady) {
        status.textContent =
            "Please wait for Stockfish 19.";
        return;
    }

    if (analysisRunning) return;

    analysisRunning = true;
    analyzeBtn.disabled = true;

    try {

        /* LOAD GAME */

        status.textContent = "Loading PGN...";

        const pgn = pastedPgn || await file.text();

        // Clean Chess.com annotations, preserving clock tags.
        function cleanChessComPgn(rawPgn) {
            return String(rawPgn)
                .replace(/\r\n?/g, "\n")
                .replace(/\{([^}]*)\}/g, (fullComment, contents) => {
                    const clock = contents.match(
                        /\[%clk\s+(\d+(?::\d+){0,2}(?:\.\d+)?)\s*\]/i
                    );

                    return clock ? `{[%clk ${clock[1]}]}` : " ";
                })
                .replace(/;[^\n]*/g, " ")
                .replace(/\[%eval\s+[^\]]*\]/gi, " ")
                .replace(/[ \t]+\n/g, "\n")
                .replace(/\n{3,}/g, "\n\n")
                .trim();
        }

        const cleanedPgn = cleanChessComPgn(pgn);

        const chess = new Chess();
        chess.loadPgn(cleanedPgn);

        displayPlayers(chess.header());
        buildGamePositions(chess);

        buildClockHistory(chess);

        if (!positions.length) {
            throw new Error("No moves found in this PGN.");
        }

        moveResults = [];
        bestMoveVisible = false;
        currentIndex = 0;

        const scores = [];
        const whiteLosses = [];
        const blackLosses = [];

        /* STEP 1: ANALYZE EVERY POSITION */

        for (let i = 0; i < fens.length; i++) {

            status.textContent =
                `Stockfish analyzing ${i + 1} of ${fens.length}...`;

            const result = await evaluatePosition(fens[i]);

            const score = whiteScore(
                result.score,
                fens[i]
            );

            const mate = whiteMate(
                result.mate,
                fens[i]
            );

            scores.push(score);

            moveResults.push({

                san: i === 0
                    ? "Start"
                    : positions[i - 1].san,

                score,
                mate,

                bestMove: result.bestMove,

                classification:
                    i === 0 ? "START" : "Pending",

                isBook: false,
                isBest: false,

                loss: 0,
                accuracyLoss: 0,
                improvement: 0
            });
        }

        /* STEP 2: OPENING BOOK */

        let stillInBook = true;

        for (let i = 1; i < moveResults.length; i++) {

            if (!stillInBook) break;

            status.textContent =
                `Checking opening database: move ${i}...`;

            const playedMove = positions[i - 1];

            const playedUci =
                playedMove.from +
                playedMove.to +
                (playedMove.promotion || "");

            const isBook = await checkBookMove(
                fens[i - 1],
                playedUci
            );

            moveResults[i].isBook = isBook;

            if (!isBook) {
                stillInBook = false;
            }
        }

        /* STEP 3: CLASSIFY MOVES + TRACK ACCURACY */

        for (let i = 1; i < moveResults.length; i++) {

            const playedMove = positions[i - 1];

            const playedUci =
                playedMove.from +
                playedMove.to +
                (playedMove.promotion || "");

            const isBest =
                moveResults[i - 1].bestMove === playedUci;

            moveResults[i].isBest = isBest;

            const moverSign =
                playedMove.color === "w" ? 1 : -1;

            const sideScoreBefore =
                scores[i - 1] * moverSign;

            const sideScoreAfter =
                scores[i] * moverSign;

            const expectedBefore =
                expectedPoints(sideScoreBefore);

            const expectedAfter =
                expectedPoints(sideScoreAfter);

            const rawLoss = Math.min(
                1,
                Math.max(
                    0,
                    expectedBefore - expectedAfter
                )
            );

            moveResults[i].improvement =
                sideScoreAfter - sideScoreBefore;

            moveResults[i].loss = rawLoss;

            const accuracyLoss =
                moveResults[i].isBook || isBest
                    ? 0
                    : rawLoss;

            moveResults[i].accuracyLoss =
                accuracyLoss;

            if (playedMove.color === "w") {
                whiteLosses.push(accuracyLoss);
            } else {
                blackLosses.push(accuracyLoss);
            }

            /* BRILLIANT MOVE */

            const brilliant =
                !moveResults[i].isBook &&
                accuracyLoss <= 0.02 &&
                sideScoreBefore < 2.0 &&
                sideScoreAfter >= -0.5 &&
                isPotentialSacrifice(
                    fens[i - 1],
                    playedMove
                );

            /* GREAT MOVE */

            const legalMoves =
                new Chess(fens[i - 1]).moves();

            const onlyLegalMove =
                legalMoves.length === 1;

            const great =
                !isBest &&
                !moveResults[i].isBook &&
                accuracyLoss <= 0.05 &&
                (
                    onlyLegalMove ||
                    (
                        moveResults[i].improvement >= 0.30 &&
                        sideScoreBefore <= 0.5 &&
                        sideScoreAfter >= 0.5
                    )
                );

            /* MISSED WIN */

            const previousMove =
                i >= 2
                    ? moveResults[i - 1]
                    : null;

            const opponentMadeError =
                previousMove &&
                (
                    previousMove.classification === "MISTAKE" ||
                    previousMove.classification === "BLUNDER"
                );

            const missedWin =
                !isBest &&
                opponentMadeError &&
                expectedBefore >= 0.80 &&
                expectedAfter < 0.80 &&
                rawLoss >= 0.02;

            /* FINAL CLASSIFICATION */

            moveResults[i].classification =
                classifyMove({

                    loss: rawLoss,

                    isBook: moveResults[i].isBook,

                    isBest,

                    brilliant,

                    great,

                    missedWin
                });
        }

        /* STEP 4: ACCURACY SCORES */

        updateAccuracyDisplay(
            whiteLosses,
            blackLosses
        );

        /* STEP 5: SHOW GAME REVIEW */

        showPosition(0);

        status.textContent =
            "Analysis complete! Accuracy and Game Review ready.";

    } catch (error) {

        console.error(error);

        status.textContent =
            "Analysis failed: " + error.message;

    } finally {

        analysisRunning = false;
        analyzeBtn.disabled = false;
    }
});

/* =========================================
   24. INITIALIZE GAME REVIEW
========================================= */

displayPlayers({});

updateEvaluationBar(0, null);
updatePlayerClocks(0);

drawBoard(new Chess(), 0);

startEngine();

/* =========================================

// =============================================
// 25. PLAY WITH BOT + TOP BUTTON + CHESS CLOCKS
// =============================================

(function initializePlayWithBot() {

    /* =====================================
       BOT PANEL
    ===================================== */

    const botPanel = document.createElement("section");
    botPanel.id = "playWithBotPanel";

    botPanel.style.cssText = `
        width: 100%;
        max-width: 1160px;
        margin: 28px auto;
        padding: 22px;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 14px;
        color: #f8fafc;
        box-sizing: border-box;
        font-family: Arial, sans-serif;
        display: none;
    `;

    botPanel.innerHTML = `
        <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:12px;
            margin-bottom:18px;
        ">
            <div>
                <h2 style="margin:0 0 7px;color:#60a5fa;font-size:25px;">
                    ♟ Play with Bot
                </h2>
                <p style="margin:0;color:#cbd5e1;font-size:14px;">
                    Play against Stockfish 19.
                </p>
            </div>

            <button id="playBotClose"
                type="button"
                style="
                    padding:10px 15px;
                    background:#475569;
                    color:white;
                    border:0;
                    border-radius:7px;
                    font-weight:bold;
                    cursor:pointer;
                ">
                Close
            </button>
        </div>

        <div class="play-bot-layout">

            <div class="play-bot-board-column">

                <div class="play-bot-clocks">

                    <div id="playBotWhiteClock" class="play-bot-clock">
                        <span>White</span>
                        <strong id="playBotWhiteTime">05:00</strong>
                    </div>

                    <div id="playBotBlackClock" class="play-bot-clock">
                        <span>Black</span>
                        <strong id="playBotBlackTime">05:00</strong>
                    </div>

                </div>

                <div id="playBotBoard"
                    class="play-bot-board"
                    aria-label="Play with bot chessboard">
                </div>

                <div id="playBotStatus"
                    class="play-bot-status"
                    role="status"
                    aria-live="polite">
                    Loading Stockfish 19...
                </div>

            </div>

            <div class="play-bot-controls">

                <label class="play-bot-label" for="playBotLevel">
                    Bot level
                </label>

                <select id="playBotLevel" class="play-bot-select">
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="tournament">Tournament</option>
                    <option value="stockfish">Stockfish 19</option>
                </select>

                <label class="play-bot-label" for="playBotTime">
                    Time control
                </label>

                <select id="playBotTime" class="play-bot-select">
                    <option value="60">1 Minute</option>
                    <option value="180">3 Minutes</option>
                    <option value="300" selected>5 Minutes</option>
                    <option value="600">10 Minutes</option>
                </select>

                <label class="play-bot-label" for="playBotSide">
                    Play as
                </label>

                <select id="playBotSide" class="play-bot-select">
                    <option value="w">White</option>
                    <option value="b">Black</option>
                </select>

                <div class="play-bot-buttons">

                    <button id="playBotNewGame"
                        type="button"
                        class="play-bot-primary"
                        disabled>
                        New Game
                    </button>

                    <button id="playBotUndo"
                        type="button"
                        class="play-bot-secondary"
                        disabled>
                        Undo
                    </button>

                </div>

                <div class="play-bot-moves-wrap">
                    <div class="play-bot-moves-title">
                        Moves
                    </div>

                    <div id="playBotMoves"
                        class="play-bot-moves">
                        No moves yet.
                    </div>
                </div>

                <p class="play-bot-note">
                    Both players receive the selected time.
                    No increment is added. Promotions automatically
                    become queens.
                </p>

            </div>
        </div>
    `;

    /* =====================================
       BOT STYLING
    ===================================== */

    const botStyle = document.createElement("style");

    botStyle.textContent = `
        .play-bot-layout {
            display:grid;
            grid-template-columns:minmax(260px,1.15fr) minmax(230px,.85fr);
            gap:22px;
            align-items:start;
        }

        .play-bot-board-column {
            min-width:0;
        }

        .play-bot-clocks {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:10px;
            width:100%;
            max-width:520px;
            margin:0 auto 12px;
        }

        .play-bot-clock {
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:8px;
            padding:12px;
            border:2px solid #334155;
            border-radius:8px;
            background:#111827;
            color:#cbd5e1;
            font-size:13px;
            box-sizing:border-box;
            transition:border-color .15s ease;
        }

        .play-bot-clock strong {
            color:white;
            font-size:21px;
            font-family:monospace;
            font-variant-numeric:tabular-nums;
        }

        .play-bot-clock.active {
            border-color:#60a5fa;
            background:#172a46;
        }

        .play-bot-board {
            display:grid;
            grid-template-columns:repeat(8,minmax(0,1fr));
            width:100%;
            max-width:520px;
            aspect-ratio:1/1;
            margin:0 auto;
            overflow:hidden;
            border:5px solid #0f172a;
            border-radius:5px;
            box-sizing:border-box;
            user-select:none;
            touch-action:manipulation;
        }

        .play-bot-square {
            position:relative;
            display:flex;
            align-items:center;
            justify-content:center;
            min-width:0;
            min-height:0;
            padding:0;
            border:0;
            border-radius:0;
            appearance:none;
            -webkit-appearance:none;
            cursor:pointer;
            box-sizing:border-box;
            overflow:hidden;
        }

        .play-bot-square.light {
            background:#f0d9b5;
        }

        .play-bot-square.dark {
            background:#b58863;
        }

        .play-bot-square.last-move::before {
            content:"";
            position:absolute;
            inset:0;
            z-index:1;
            background:rgba(246,226,75,.28);
            pointer-events:none;
        }

        .play-bot-square.selected {
            box-shadow:inset 0 0 0 3px rgba(255,235,70,.95);
        }

        .play-bot-square img {
            position:relative;
            z-index:2;
            display:block;
            width:92%;
            height:92%;
            object-fit:contain;
            pointer-events:none;
        }

        .play-bot-dot {
            position:absolute;
            z-index:3;
            width:25%;
            height:25%;
            border-radius:50%;
            background:rgba(15,23,42,.35);
            pointer-events:none;
        }

        .play-bot-square.has-piece-target::after {
            content:"";
            position:absolute;
            z-index:3;
            inset:4px;
            border:4px solid rgba(15,23,42,.35);
            border-radius:50%;
            pointer-events:none;
        }

        .play-bot-coordinate {
            position:absolute;
            z-index:4;
            font-family:Arial,sans-serif;
            font-size:clamp(8px,1.5vw,11px);
            font-weight:700;
            line-height:1;
            opacity:.82;
            pointer-events:none;
            text-shadow:0 1px 1px rgba(0,0,0,.12);
        }

        .play-bot-coordinate.rank {
            top:3px;
            left:4px;
        }

        .play-bot-coordinate.file {
            right:4px;
            bottom:3px;
        }

        .play-bot-square.light .play-bot-coordinate {
            color:#9b6b45;
        }

        .play-bot-square.dark .play-bot-coordinate {
            color:#f5dfc2;
        }

        .play-bot-square:focus-visible {
            outline:3px solid #60a5fa;
            outline-offset:-3px;
            z-index:5;
        }

        .play-bot-status {
            max-width:520px;
            min-height:42px;
            margin:12px auto 0;
            padding:11px 13px;
            background:#111827;
            border:1px solid #475569;
            border-radius:8px;
            color:#e2e8f0;
            font-size:14px;
            line-height:1.4;
            box-sizing:border-box;
        }

        .play-bot-controls {
            min-width:0;
        }

        .play-bot-label {
            display:block;
            margin:0 0 7px;
            color:#cbd5e1;
            font-size:13px;
            font-weight:700;
        }

        .play-bot-select {
            display:block;
            width:100%;
            margin:0 0 17px;
            padding:11px 12px;
            background:#111827;
            color:#fff;
            border:1px solid #475569;
            border-radius:7px;
            font-size:14px;
            box-sizing:border-box;
        }

        .play-bot-buttons {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:9px;
            margin:5px 0 20px;
        }

        .play-bot-primary,
        .play-bot-secondary {
            padding:12px 10px;
            border:0;
            border-radius:7px;
            color:white;
            font-size:14px;
            font-weight:700;
            cursor:pointer;
        }

        .play-bot-primary {
            background:#2563eb;
        }

        .play-bot-secondary {
            background:#475569;
        }

        .play-bot-primary:disabled,
        .play-bot-secondary:disabled {
            opacity:.45;
            cursor:not-allowed;
        }

        .play-bot-moves-wrap {
            padding:13px;
            background:#111827;
            border:1px solid #334155;
            border-radius:8px;
        }

        .play-bot-moves-title {
            margin-bottom:8px;
            color:#93c5fd;
            font-size:14px;
            font-weight:700;
        }

        .play-bot-moves {
            min-height:42px;
            max-height:180px;
            overflow-y:auto;
            color:#e2e8f0;
            font-family:monospace;
            font-size:13px;
            line-height:1.8;
            overflow-wrap:anywhere;
            white-space:pre-wrap;
        }

        .play-bot-note {
            margin:13px 0 0;
            color:#94a3b8;
            font-size:12px;
            line-height:1.5;
        }

        /* Fixed button at the top of the website. */

        #openPlayWithBotButton {
            position:fixed;
            top:14px;
            right:18px;
            z-index:99999;
            padding:12px 18px;
            background:#2563eb;
            color:white;
            border:1px solid #60a5fa;
            border-radius:9px;
            font-family:Arial,sans-serif;
            font-size:14px;
            font-weight:700;
            cursor:pointer;
            box-shadow:0 5px 18px rgba(0,0,0,.3);
        }

        #openPlayWithBotButton:hover {
            background:#1d4ed8;
        }

        @media(max-width:700px) {
            .play-bot-layout {
                grid-template-columns:1fr;
            }

            .play-bot-controls {
                width:100%;
            }

            #openPlayWithBotButton {
                top:10px;
                right:10px;
                padding:10px 12px;
                font-size:12px;
            }
        }
    `;

    document.head.appendChild(botStyle);

    /* =====================================
       INSERT BOT PANEL
    ===================================== */

    if (pgnPasteWrapper && pgnPasteWrapper.parentElement) {
        pgnPasteWrapper.insertAdjacentElement(
            "afterend",
            botPanel
        );
    } else {
        document.body.appendChild(botPanel);
    }

    /* =====================================
       TOP BUTTON
    ===================================== */

    const openBotButton = document.createElement("button");

    openBotButton.id = "openPlayWithBotButton";
    openBotButton.type = "button";
    openBotButton.textContent = "♟ Play with Bot";
    openBotButton.setAttribute("aria-expanded", "false");

    document.body.appendChild(openBotButton);

    function toggleBotPanel() {
        const opening = botPanel.style.display === "none";

        botPanel.style.display = opening ? "block" : "none";

        openBotButton.textContent =
            opening ? "✕ Close Bot" : "♟ Play with Bot";

        openBotButton.setAttribute(
            "aria-expanded",
            String(opening)
        );

        if (opening) {
            botPanel.scrollIntoView({
                behavior:"smooth",
                block:"start"
            });
        }
    }

    openBotButton.addEventListener(
        "click",
        toggleBotPanel
    );

    botPanel.querySelector("#playBotClose")
        .addEventListener("click", toggleBotPanel);

    /* =====================================
       BOT ELEMENTS
    ===================================== */

    const botBoardElement =
        botPanel.querySelector("#playBotBoard");

    const botStatusElement =
        botPanel.querySelector("#playBotStatus");

    const botLevelSelect =
        botPanel.querySelector("#playBotLevel");

    const botTimeSelect =
        botPanel.querySelector("#playBotTime");

    const botSideSelect =
        botPanel.querySelector("#playBotSide");

    const botNewGameButton =
        botPanel.querySelector("#playBotNewGame");

    const botUndoButton =
        botPanel.querySelector("#playBotUndo");

    const botMovesElement =
        botPanel.querySelector("#playBotMoves");

    const whiteClockBox =
        botPanel.querySelector("#playBotWhiteClock");

    const blackClockBox =
        botPanel.querySelector("#playBotBlackClock");

    const whiteClockText =
        botPanel.querySelector("#playBotWhiteTime");

    const blackClockText =
        botPanel.querySelector("#playBotBlackTime");

    /* =====================================
       BOT LEVELS
    ===================================== */

    const BOT_LEVELS = {
        beginner: {
            skill:0,
            depth:5
        },

        intermediate: {
            skill:5,
            depth:8
        },

        advanced: {
            skill:12,
            depth:11
        },

        tournament: {
            skill:18,
            depth:14
        },

        stockfish: {
            skill:20,
            depth:18
        }
    };

    /* =====================================
       BOT VARIABLES
    ===================================== */

    let botEngine = null;
    let botEngineReady = false;

    let botSearchResolve = null;
    let botSearchReject = null;

    let botThinking = false;
    let botFlagged = false;

    let botGame = new Chess();

    let humanColor = "w";

    let selectedBotSquare = null;
    let lastBotMove = null;

    /* =====================================
       CHESS CLOCK VARIABLES
    ===================================== */

    let botClockRemaining = {
        w:300,
        b:300
    };

    let botClockActiveColor = null;
    let botClockInterval = null;
    let botClockLastTick = null;

    function formatBotTime(seconds) {
        const safeSeconds = Math.max(
            0,
            Math.ceil(seconds)
        );

        const minutes = Math.floor(
            safeSeconds / 60
        );

        const remainingSeconds =
            safeSeconds % 60;

        return (
            String(minutes).padStart(2, "0") +
            ":" +
            String(remainingSeconds).padStart(2, "0")
        );
    }

    function renderBotClocks() {

        whiteClockText.textContent =
            formatBotTime(botClockRemaining.w);

        blackClockText.textContent =
            formatBotTime(botClockRemaining.b);

        whiteClockBox.classList.toggle(
            "active",
            botClockActiveColor === "w"
        );

        blackClockBox.classList.toggle(
            "active",
            botClockActiveColor === "b"
        );
    }

    function stopBotClock() {

        if (botClockInterval !== null) {
            clearInterval(botClockInterval);
        }

        botClockInterval = null;
        botClockLastTick = null;
        botClockActiveColor = null;

        renderBotClocks();
    }

    function flagBotPlayer(color) {

        if (botFlagged) return;

        botClockRemaining[color] = 0;

        stopBotClock();

        botFlagged = true;

        const winner = color === "w" ? "Black" : "White";

        setBotStatus(
            `${colorName(color)} ran out of time! ${winner} wins on time.`
        );

        // Stop Stockfish if it is still thinking.
        if (botEngine && botThinking) {
            botEngine.postMessage("stop");
        }

        renderBotBoard();
    }

    function updateBotClock() {

        if (
            botClockActiveColor === null ||
            botFlagged
        ) {
            return;
        }

        const now = Date.now();

        const elapsed =
            (now - botClockLastTick) / 1000;

        botClockLastTick = now;

        const color = botClockActiveColor;

        botClockRemaining[color] = Math.max(
            0,
            botClockRemaining[color] - elapsed
        );

        renderBotClocks();

        if (botClockRemaining[color] <= 0) {
            flagBotPlayer(color);
        }
    }

    function startBotClock(color) {

        if (botFlagged || botGame.isGameOver()) {
            return;
        }

        if (botClockInterval !== null) {
            clearInterval(botClockInterval);
        }

        botClockActiveColor = color;
        botClockLastTick = Date.now();

        renderBotClocks();

        botClockInterval = setInterval(
            updateBotClock,
            100
        );
    }

    /* =====================================
       GENERAL HELPERS
    ===================================== */

    function setBotStatus(message) {
        botStatusElement.textContent = message;
    }

    function oppositeColor(color) {
        return color === "w" ? "b" : "w";
    }

    function colorName(color) {
        return color === "w" ? "White" : "Black";
    }

    function getBotGameOverMessage() {

        if (botGame.isCheckmate()) {
            return `Checkmate! ${colorName(oppositeColor(botGame.turn()))} wins.`;
        }

        if (botGame.isStalemate()) {
            return "Draw by stalemate.";
        }

        if (botGame.isThreefoldRepetition()) {
            return "Draw by threefold repetition.";
        }

        if (botGame.isInsufficientMaterial()) {
            return "Draw by insufficient material.";
        }

        if (botGame.isDraw()) {
            return "The game is a draw.";
        }

        return "";
    }

    /* =====================================
       DISPLAY MOVE HISTORY
    ===================================== */

    function renderBotMoves() {

        const history = botGame.history();

        if (!history.length) {
            botMovesElement.textContent = "No moves yet.";
            return;
        }

        const rows = [];

        for (let i = 0; i < history.length; i += 2) {

            const moveNumber =
                Math.floor(i / 2) + 1;

            rows.push(
                `${moveNumber}. ${history[i]}${history[i + 1] ? "  " + history[i + 1] : ""}`
            );
        }

        botMovesElement.textContent =
            rows.join("\n");
    }

    /* =====================================
       DRAW BOT BOARD
    ===================================== */

    function renderBotBoard() {

        botBoardElement.innerHTML = "";

        const position = botGame.board();

        const legalTargets = selectedBotSquare
            ? botGame.moves({
                square:selectedBotSquare,
                verbose:true
            }).map(move => move.to)
            : [];

        for (let viewRow = 0; viewRow < 8; viewRow++) {

            for (let viewCol = 0; viewCol < 8; viewCol++) {

                const rank = humanColor === "w"
                    ? 8 - viewRow
                    : viewRow + 1;

                const file = humanColor === "w"
                    ? "abcdefgh"[viewCol]
                    : "hgfedcba"[viewCol];

                const squareName = file + rank;

                const fileIndex =
                    "abcdefgh".indexOf(file);

                const boardRowIndex = 8 - rank;

                const piece =
                    position[boardRowIndex][fileIndex];

                const square =
                    document.createElement("button");

                square.type = "button";

                square.className =
                    "play-bot-square " +
                    ((viewRow + viewCol) % 2 === 0
                        ? "light"
                        : "dark");

                square.setAttribute(
                    "aria-label",
                    squareName
                );

                square.title = squareName;

                if (selectedBotSquare === squareName) {
                    square.classList.add("selected");
                }

                if (
                    lastBotMove &&
                    (
                        lastBotMove.from === squareName ||
                        lastBotMove.to === squareName
                    )
                ) {
                    square.classList.add("last-move");
                }

                if (piece) {

                    const image =
                        document.createElement("img");

                    const pieceColor =
                        piece.color === "w" ? "w" : "b";

                    const pieceType = {
                        k:"K",
                        q:"Q",
                        r:"R",
                        b:"B",
                        n:"N",
                        p:"P"
                    }[piece.type];

                    image.src =
                        `https://lichess1.org/assets/piece/cburnett/${pieceColor}${pieceType}.svg`;

                    image.alt =
                        `${colorName(piece.color)} ${piece.type}`;

                    image.draggable = false;

                    square.appendChild(image);
                }

                if (legalTargets.includes(squareName)) {

                    if (piece) {

                        square.classList.add(
                            "has-piece-target"
                        );

                    } else {

                        const dot =
                            document.createElement("span");

                        dot.className = "play-bot-dot";

                        square.appendChild(dot);
                    }
                }

                // Rank coordinates.
                if (viewCol === 0) {

                    const rankLabel =
                        document.createElement("span");

                    rankLabel.className =
                        "play-bot-coordinate rank";

                    rankLabel.textContent =
                        String(rank);

                    square.appendChild(rankLabel);
                }

                // File coordinates.
                if (viewRow === 7) {

                    const fileLabel =
                        document.createElement("span");

                    fileLabel.className =
                        "play-bot-coordinate file";

                    fileLabel.textContent = file;

                    square.appendChild(fileLabel);
                }

                square.addEventListener(
                    "click",
                    () => handleBotSquareClick(squareName)
                );

                botBoardElement.appendChild(square);
            }
        }

        botUndoButton.disabled =
            botThinking ||
            botFlagged ||
            botGame.isGameOver() ||
            botGame.history().length === 0;

        botNewGameButton.disabled =
            !botEngineReady || botThinking;

        botLevelSelect.disabled = botThinking;
        botSideSelect.disabled = botThinking;
    }

    /* =====================================
       START STOCKFISH WORKER
    ===================================== */

    function startBotEngine() {

        try {

            botEngine = new Worker(
                "./stockfish-19-lite-single.js"
            );

            botEngine.onmessage = event => {

                const message =
                    String(event.data).trim();

                if (message === "uciok") {

                    botEngine.postMessage(
                        "setoption name Threads value 1"
                    );

                    botEngine.postMessage("isready");

                    return;
                }

                if (message === "readyok") {

                    botEngineReady = true;

                    renderBotBoard();

                    setBotStatus(
                        "Bot ready. Choose your settings and click New Game."
                    );

                    return;
                }

                if (
                    message.startsWith("bestmove ") &&
                    botSearchResolve
                ) {

                    const move =
                        message.split(/\s+/)[1];

                    const resolve = botSearchResolve;

                    botSearchResolve = null;
                    botSearchReject = null;

                    resolve(move);
                }
            };

            botEngine.onerror = error => {

                console.error(
                    "Bot engine error:",
                    error
                );

                botEngineReady = false;

                const reject = botSearchReject;

                botSearchResolve = null;
                botSearchReject = null;

                if (reject) {
                    reject(
                        new Error(
                            "Stockfish 19 bot could not load."
                        )
                    );
                }

                setBotStatus(
                    "Could not load Stockfish. Check your engine file."
                );

                renderBotBoard();
            };

            botEngine.postMessage("uci");

        } catch (error) {

            console.error(error);

            setBotStatus(
                "Could not start the Stockfish bot."
            );
        }
    }

    /* =====================================
       REQUEST BOT MOVE
    ===================================== */

    function requestBotMove(fen) {

        return new Promise((resolve, reject) => {

            if (!botEngine || !botEngineReady) {

                reject(
                    new Error("The bot engine is not ready.")
                );

                return;
            }

            if (botSearchResolve) {

                reject(
                    new Error("The bot is already thinking.")
                );

                return;
            }

            const level =
                BOT_LEVELS[botLevelSelect.value] ||
                BOT_LEVELS.beginner;

            botSearchResolve = resolve;
            botSearchReject = reject;

            botEngine.postMessage(
                `setoption name Skill Level value ${level.skill}`
            );

            botEngine.postMessage(
                `position fen ${fen}`
            );

            botEngine.postMessage(
                `go depth ${level.depth}`
            );
        });
    }

    /* =====================================
       BOT MAKES A MOVE
    ===================================== */

    async function makeBotMove() {

        if (
            botThinking ||
            botFlagged ||
            !botEngineReady ||
            botGame.isGameOver()
        ) {
            return;
        }

        if (botGame.turn() === humanColor) {
            return;
        }

        botThinking = true;

        selectedBotSquare = null;

        renderBotBoard();

        setBotStatus(
            `${botLevelSelect.options[botLevelSelect.selectedIndex].text} is thinking...`
        );

        try {

            const uci =
                await requestBotMove(botGame.fen());

            // Do not complete a move after the clock expires.
            if (botFlagged) return;

            if (
                !uci ||
                uci === "(none)" ||
                uci === "0000"
            ) {

                const message =
                    getBotGameOverMessage();

                if (message) {
                    stopBotClock();
                }

                setBotStatus(
                    message || "The bot has no legal move."
                );

                return;
            }

            const match = uci.match(
                /^([a-h][1-8])([a-h][1-8])([qrbn])?$/
            );

            if (!match) {
                throw new Error(
                    `Stockfish returned an invalid move: ${uci}`
                );
            }

            const played = botGame.move({

                from:match[1],
                to:match[2],
                promotion:match[3] || "q"

            });

            if (!played) {
                throw new Error(
                    "The bot returned an illegal move."
                );
            }

            lastBotMove = {
                from:played.from,
                to:played.to
            };

            renderBotBoard();
            renderBotMoves();

            const gameOverMessage =
                getBotGameOverMessage();

            if (gameOverMessage) {

                stopBotClock();

                setBotStatus(gameOverMessage);

            } else {

                // Start the human player's clock.
                startBotClock(botGame.turn());

                setBotStatus(
                    "Your turn. Make a move on the board."
                );
            }

        } catch (error) {

            console.error(
                "Bot move failed:",
                error
            );

            if (!botFlagged) {
                setBotStatus(
                    error.message ||
                    "The bot could not make a move."
                );
            }

        } finally {

            botThinking = false;

            renderBotBoard();
        }
    }

    /* =====================================
       HUMAN MAKES A MOVE
    ===================================== */

    function handleBotSquareClick(squareName) {

        if (
            !botEngineReady ||
            botThinking ||
            botFlagged ||
            botGame.isGameOver() ||
            botGame.turn() !== humanColor
        ) {
            return;
        }

        const clickedPiece =
            botGame.get(squareName);

        if (!selectedBotSquare) {

            if (
                clickedPiece &&
                clickedPiece.color === humanColor
            ) {

                selectedBotSquare = squareName;

                renderBotBoard();
            }

            return;
        }

        if (selectedBotSquare === squareName) {

            selectedBotSquare = null;

            renderBotBoard();

            return;
        }

        if (
            clickedPiece &&
            clickedPiece.color === humanColor
        ) {

            selectedBotSquare = squareName;

            renderBotBoard();

            return;
        }

        const legalTargets = botGame.moves({
            square:selectedBotSquare,
            verbose:true
        }).map(move => move.to);

        if (!legalTargets.includes(squareName)) {

            selectedBotSquare = null;

            renderBotBoard();

            setBotStatus(
                "That move is not legal. Select one of your pieces."
            );

            return;
        }

        try {

            const played = botGame.move({

                from:selectedBotSquare,
                to:squareName,
                promotion:"q"

            });

            if (!played) {
                throw new Error("That move is not legal.");
            }

            lastBotMove = {
                from:played.from,
                to:played.to
            };

            selectedBotSquare = null;

            renderBotBoard();
            renderBotMoves();

            const gameOverMessage =
                getBotGameOverMessage();

            if (gameOverMessage) {

                stopBotClock();

                setBotStatus(gameOverMessage);

            } else {

                // The bot's time begins immediately.
                startBotClock(botGame.turn());

                makeBotMove();
            }

        } catch (error) {

            selectedBotSquare = null;

            renderBotBoard();

            setBotStatus(
                error.message ||
                "Could not make that move."
            );
        }
    }

    /* =====================================
       START NEW GAME
    ===================================== */

    function startNewBotGame() {

        if (!botEngineReady || botThinking) {
            return;
        }

        // Stop the previous game clock.
        stopBotClock();

        botFlagged = false;

        humanColor = botSideSelect.value;

        botGame = new Chess();

        selectedBotSquare = null;
        lastBotMove = null;

        // Set both clocks to the selected time.
        const startingTime =
            Number(botTimeSelect.value) || 300;

        botClockRemaining = {
            w:startingTime,
            b:startingTime
        };

        renderBotClocks();
        renderBotBoard();
        renderBotMoves();

        setBotStatus(
            `New game started. You are ${colorName(humanColor)}.`
        );

        // White always moves first.
        // If the human chose Black, the bot starts.
        startBotClock(botGame.turn());

        if (botGame.turn() !== humanColor) {
            makeBotMove();
        }
    }

    /* =====================================
       UNDO
    ===================================== */

    async function undoBotTurn() {

        if (
            botThinking ||
            botFlagged ||
            botGame.history().length === 0
        ) {
            return;
        }

        stopBotClock();

        botGame.undo();

        // Also undo the human's previous move
        // if the bot has already replied.
        if (
            botGame.history().length > 0 &&
            botGame.turn() !== humanColor
        ) {
            botGame.undo();
        }

        selectedBotSquare = null;
        lastBotMove = null;

        renderBotBoard();
        renderBotMoves();

        if (botGame.turn() !== humanColor) {

            startBotClock(botGame.turn());

            setBotStatus("Bot is restoring its turn...");

            await makeBotMove();

        } else {

            startBotClock(humanColor);

            setBotStatus("Move undone. Your turn.");
        }
    }

    /* =====================================
       BUTTON EVENTS
    ===================================== */

    botNewGameButton.addEventListener(
        "click",
        startNewBotGame
    );

    botUndoButton.addEventListener(
        "click",
        undoBotTurn
    );

    botSideSelect.addEventListener(
        "change",
        startNewBotGame
    );

    botLevelSelect.addEventListener(
        "change",
        () => {

            const levelName =
                botLevelSelect.options[
                    botLevelSelect.selectedIndex
                ].text;

            setBotStatus(
                `Bot level set to ${levelName}. It will apply to the next bot move.`
            );
        }
    );

    botTimeSelect.addEventListener(
        "change",
        () => {

            const timeName =
                botTimeSelect.options[
                    botTimeSelect.selectedIndex
                ].text;

            setBotStatus(
                `Time control set to ${timeName}. Start a new game to apply it.`
            );
        }
    );

    /* =====================================
       INITIALIZE
    ===================================== */

    renderBotClocks();
    renderBotBoard();
    renderBotMoves();

    startBotEngine();

})();
