
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

/* =========================================
   FREE CHESS REVIEW
   Stockfish 19 + Lichess Opening Explorer
   PGN UPLOAD + PGN PASTE
   PLAYER USERNAMES
   EXPECTED-POINTS CLASSIFICATIONS
   SHOW BEST MOVE
========================================= */

const pgnFile = document.getElementById("pgnFile");
const analyzeBtn = document.getElementById("analyzeBtn");

const status = document.getElementById("status");
const evaluation = document.getElementById("evaluation");
const bestMove = document.getElementById("bestMove");
const moveList = document.getElementById("moveList");
const board = document.getElementById("board");

let engine = null;
let engineReady = false;
let analysisRunning = false;
let activeRequest = null;

let positions = [];
let fens = [];
let moveResults = [];
let currentIndex = 0;
let bestMoveVisible = false;

/* =========================================
   PLAYER INFORMATION
========================================= */

// Display player names above the chessboard.

const playerInfo = document.createElement("div");

playerInfo.style.cssText = `
    display: none;
    width: 100%;
    max-width: 500px;
    margin: 0 auto 12px;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
`;

if (board.parentElement) {
    board.parentElement.style.flexDirection = "column";
    board.parentElement.style.alignItems = "center";
    board.parentElement.insertBefore(playerInfo, board);
}

function getPlayerName(value) {

    const name = String(value || "").trim();

    if (
        !name ||
        name === "?" ||
        name.toLowerCase() === "unknown" ||
        name.toLowerCase() === "anonymous"
    ) {
        return "";
    }

    return name;
}

function displayPlayers(headers = {}) {

    const whiteName = getPlayerName(headers.White);
    const blackName = getPlayerName(headers.Black);

    playerInfo.innerHTML = "";

    if (!whiteName && !blackName) {
        playerInfo.style.display = "none";
        return;
    }

    function createPlayer(label, name, color) {

        if (!name) return null;

        const container = document.createElement("div");

        container.style.cssText = `
            display: flex;
            align-items: center;
            gap: 8px;
            background: #1e293b;
            border: 1px solid #334155;
            padding: 9px 13px;
            border-radius: 8px;
            min-width: 0;
            flex: 1;
        `;

        const dot = document.createElement("span");

        dot.style.cssText = `
            width: 12px;
            height: 12px;
            min-width: 12px;
            border-radius: 50%;
            background: ${color};
            border: 1px solid #94a3b8;
        `;

        const text = document.createElement("div");

        text.style.cssText = `
            min-width: 0;
            overflow: hidden;
        `;

        const playerLabel = document.createElement("div");

        playerLabel.textContent = label;

        playerLabel.style.cssText = `
            font-size: 11px;
            color: #94a3b8;
            margin-bottom: 3px;
            text-transform: uppercase;
            font-weight: bold;
        `;

        const username = document.createElement("div");

        username.textContent = name;

        username.title = name;

        username.style.cssText = `
            color: #ffffff;
            font-size: 14px;
            font-weight: bold;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        `;

        text.append(playerLabel, username);

        container.append(dot, text);

        return container;
    }

    const white = createPlayer(
        "WHITE",
        whiteName,
        "#f8fafc"
    );

    const black = createPlayer(
        "BLACK",
        blackName,
        "#171717"
    );

    if (white) playerInfo.appendChild(white);
    if (black) playerInfo.appendChild(black);

    playerInfo.style.display = "flex";
}

/* =========================================
   PGN COPY AND PASTE INPUT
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
    'Paste your chess PGN here...\n\nExample:\n[White "Username1"]\n[Black "Username2"]\n\n1. e4 e5 2. Nf3 Nc6';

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
   CLASSIFICATION SYMBOLS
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
   EXPECTED POINTS CONVERSION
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

/* =========================================
   UCI MOVE HELPERS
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
        (promotion
            ? ` = ${promotion.toUpperCase()}`
            : "");
}

/* =========================================
   START STOCKFISH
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

                status.textContent =
                    "Stockfish 19 is ready!";
            }

            if (
                activeRequest &&
                message.startsWith("info ")
            ) {

                const cp = message.match(
                    /score cp (-?\d+)/
                );

                const mate = message.match(
                    /score mate (-?\d+)/
                );

                if (cp) {

                    activeRequest.score =
                        Number(cp[1]) / 100;
                }

                if (mate) {

                    activeRequest.score =
                        Number(mate[1]) > 0
                            ? 100
                            : -100;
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

                    bestMove: message.split(" ")[1]
                });
            }
        };

        engine.onerror = function(error) {

            engineReady = false;

            status.textContent =
                "Stockfish failed to load.";

            console.error(error);
        };

        engine.postMessage("uci");

    } catch (error) {

        status.textContent =
            "Could not start Stockfish.";

        console.error(error);
    }
}

/* =========================================
   STOCKFISH POSITION ANALYSIS
========================================= */

function evaluatePosition(fen) {

    return new Promise((resolve, reject) => {

        if (!engine || !engineReady) {

            reject(
                new Error("Stockfish is not ready.")
            );

            return;
        }

        if (activeRequest) {

            reject(
                new Error("Stockfish is busy.")
            );

            return;
        }

        activeRequest = {

            resolve,
            reject,
            score: 0
        };

        engine.postMessage(
            "position fen " + fen
        );

        engine.postMessage("go depth 10");
    });
}

/* =========================================
   WHITE PERSPECTIVE
========================================= */

function whiteScore(score, fen) {

    return fen.split(" ")[1] === "w"
        ? score
        : -score;
}

/* =========================================
   LICHESS OPENING DATABASE
========================================= */

async function checkBookMove(fen, playedUci) {

    try {

        const params = new URLSearchParams({

            fen: fen,

            moves: "20",

            topGames: "0"
        });

        const url =
            "https://explorer.lichess.ovh/masters?" +
            params.toString();

        const response = await fetch(url);

        if (!response.ok) {

            throw new Error(
                "Opening database unavailable."
            );
        }

        const data = await response.json();

        if (!Array.isArray(data.moves)) {
            return false;
        }

        return data.moves.some(move =>
            move.uci === playedUci
        );

    } catch (error) {

        console.warn(
            "Opening database error:",
            error
        );

        return false;
    }
}

/* =========================================
   BRILLIANT MOVE DETECTION
========================================= */

function isPotentialSacrifice(fen, playedMove) {

    if (
        !["n", "b", "r", "q"].includes(
            playedMove.piece
        )
    ) {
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
   MOVE CLASSIFICATIONS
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
   DRAW BEST MOVE ARROW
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

    const startOffset = 25;
    const endOffset = 34;

    const startX =
        x1 + dx / distance * startOffset;

    const startY =
        y1 + dy / distance * startOffset;

    const endX =
        x2 - dx / distance * endOffset;

    const endY =
        y2 - dy / distance * endOffset;

    const svgNS = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(
        svgNS,
        "svg"
    );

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
        overflow: visible;
    `;

    const defs = document.createElementNS(
        svgNS,
        "defs"
    );

    const marker = document.createElementNS(
        svgNS,
        "marker"
    );

    marker.setAttribute("id", "bestMoveArrowHead");
    marker.setAttribute("markerWidth", "8");
    marker.setAttribute("markerHeight", "8");
    marker.setAttribute("refX", "5");
    marker.setAttribute("refY", "5");
    marker.setAttribute("orient", "auto");
    marker.setAttribute("viewBox", "0 0 10 10");

    const arrowHead = document.createElementNS(
        svgNS,
        "path"
    );

    arrowHead.setAttribute(
        "d",
        "M 0 0 L 10 5 L 0 10 z"
    );

    arrowHead.setAttribute("fill", "#16a34a");

    marker.appendChild(arrowHead);
    defs.appendChild(marker);
    svg.appendChild(defs);

    // Highlight the starting and destination squares.

    [from, to].forEach(squareName => {

        const col = files.indexOf(squareName[0]);
        const row = 8 - Number(squareName[1]);

        const rect = document.createElementNS(
            svgNS,
            "rect"
        );

        rect.setAttribute("x", col * 100 + 5);
        rect.setAttribute("y", row * 100 + 5);
        rect.setAttribute("width", 90);
        rect.setAttribute("height", 90);
        rect.setAttribute("rx", 9);
        rect.setAttribute("fill", "#22c55e");
        rect.setAttribute("opacity", "0.20");

        svg.appendChild(rect);
    });

    const line = document.createElementNS(
        svgNS,
        "line"
    );

    line.setAttribute("x1", startX);
    line.setAttribute("y1", startY);
    line.setAttribute("x2", endX);
    line.setAttribute("y2", endY);

    line.setAttribute("stroke", "#16a34a");
    line.setAttribute("stroke-width", "14");
    line.setAttribute("stroke-linecap", "round");

    line.setAttribute(
        "marker-end",
        "url(#bestMoveArrowHead)"
    );

    line.setAttribute("opacity", "0.95");

    svg.appendChild(line);

    board.appendChild(svg);
}

/* =========================================
   SHOW / HIDE BEST MOVE
========================================= */

function toggleBestMove() {

    const result = moveResults[currentIndex];

    if (
        !result ||
        !isValidUci(result.bestMove)
    ) {

        status.textContent =
            "No legal best move is available in this position.";

        return;
    }

    bestMoveVisible = !bestMoveVisible;

    const chess = new Chess(fens[currentIndex]);

    // drawBoard will draw the arrow when enabled.

    drawBoard(chess, currentIndex);

    status.textContent = bestMoveVisible
        ? "Engine best move: " + formatUciMove(result.bestMove)
        : "Best move arrow hidden.";

    displayMoves();
}

/* =========================================
   DRAW CHESSBOARD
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
                (
                    (row + col) % 2 === 0
                        ? "light"
                        : "dark"
                );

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

            /* CLASSIFICATION BADGE */

            if (
                lastMove &&
                lastClassification &&
                lastClassification.symbol &&
                squareName === lastMove.to
            ) {

                const badge =
                    document.createElement("span");

                badge.className =
                    "move-evaluation-badge";

                badge.textContent =
                    lastClassification.symbol;

                badge.title =
                    lastClassification.label;

                badge.setAttribute(
                    "aria-label",
                    lastClassification.label
                );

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

                    background:
                        lastClassification.color,

                    color: "#ffffff",

                    border:
                        "2px solid rgba(255,255,255,0.95)",

                    boxShadow:
                        "0 1px 4px rgba(0,0,0,0.55)",

                    fontFamily: "Arial, sans-serif",

                    fontSize:
                        lastClassification.symbol.length > 1
                            ? "10px"
                            : "13px",

                    fontWeight: "900",
                    lineHeight: "1",

                    zIndex: "5",
                    pointerEvents: "none",
                    boxSizing: "border-box"
                });

                square.appendChild(badge);
            }

            /* COORDINATES */

            if (col === 0) {

                const rank =
                    document.createElement("span");

                rank.className =
                    "square-coordinate";

                rank.textContent = 8 - row;

                square.appendChild(rank);
            }

            if (row === 7) {

                const file =
                    document.createElement("span");

                file.className =
                    "square-coordinate";

                file.textContent = "abcdefgh"[col];

                square.appendChild(file);
            }

            board.appendChild(square);
        }
    }

    // Display the arrow once, if enabled.

    if (
        bestMoveVisible &&
        moveResults[moveIndex] &&
        isValidUci(moveResults[moveIndex].bestMove)
    ) {

        drawBestMoveArrow(
            moveResults[moveIndex].bestMove
        );
    }
}

/* =========================================
   SHOW A POSITION
========================================= */

function showPosition(index) {

    if (
        index < 0 ||
        index >= fens.length
    ) {
        return;
    }

    currentIndex = index;

    bestMoveVisible = false;

    const chess = new Chess(fens[index]);

    drawBoard(chess, index);

    const result = moveResults[index];

    evaluation.textContent = result
        ? "Evaluation: " + result.score.toFixed(2)
        : "Evaluation: --";

    bestMove.textContent = result
        ? "Best Move: " + formatUciMove(result.bestMove)
        : "Best Move: --";

    status.textContent =
        index === 0
            ? "Starting position"
            : "Position after " + index + " moves";

    displayMoves();
}

/* =========================================
   DISPLAY MOVE LIST
========================================= */

function displayMoves() {

    moveList.innerHTML = "";

    if (moveResults.length === 0) {

        moveList.textContent =
            "Move list will appear here.";

        return;
    }

    const navigation =
        document.createElement("div");

    navigation.className =
        "move-navigation";

    const previous =
        document.createElement("button");

    previous.textContent = "← Previous";

    previous.disabled =
        currentIndex === 0;

    previous.onclick = () => {

        showPosition(currentIndex - 1);
    };

    const next =
        document.createElement("button");

    next.textContent = "Next →";

    next.disabled =
        currentIndex >= positions.length;

    next.onclick = () => {

        showPosition(currentIndex + 1);
    };

    /* SHOW BEST MOVE BUTTON */

    const showBestButton =
        document.createElement("button");

    showBestButton.textContent =
        bestMoveVisible
            ? "Hide Best Move"
            : "Show Best Move";

    showBestButton.disabled =
        !moveResults[currentIndex] ||
        !isValidUci(moveResults[currentIndex].bestMove);

    showBestButton.onclick = toggleBestMove;

    navigation.append(
        previous,
        next,
        showBestButton
    );

    moveList.appendChild(navigation);

    /* MOVE CLASSIFICATIONS */

    const list =
        document.createElement("div");

    list.className =
        "move-classifications";

    moveResults.forEach((result, index) => {

        if (index === 0) return;

        const item =
            document.createElement("button");

        item.className = "move-item";

        const moveNumber =
            Math.ceil(index / 2);

        const side =
            index % 2 === 1 ? "." : "...";

        if (index === currentIndex) {

            item.classList.add("active-move");
        }

        const number =
            document.createElement("span");

        number.className = "move-number";

        number.textContent =
            `${moveNumber}${side}`;

        const notation =
            document.createElement("span");

        notation.className = "move-notation";

        notation.textContent = result.san;

        const classification =
            classifications[result.classification];

        const symbol =
            document.createElement("span");

        symbol.className = "move-symbol";

        symbol.textContent =
            classification.symbol;

        symbol.style.color =
            classification.color;

        symbol.title =
            classification.label;

        item.append(number, notation);

        if (classification.symbol) {

            item.appendChild(symbol);
        }

        item.title =
            `${result.san} — ${classification.label}` +
            ` (Expected-point loss: ${result.loss.toFixed(3)})`;

        item.onclick = () => {

            showPosition(index);
        };

        list.appendChild(item);
    });

    moveList.appendChild(list);
}

/* =========================================
   BUILD ALL GAME POSITIONS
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
   ANALYZE GAME
========================================= */

analyzeBtn.addEventListener(
    "click",
    async function() {

        const file = pgnFile.files[0];

        const pastedPgn =
            pgnPasteBox.value.trim();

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

            /* STEP 1: LOAD PGN */

            status.textContent =
                "Loading PGN...";

            const pgn =
                pastedPgn || await file.text();

            const chess = new Chess();

            chess.loadPgn(pgn);

            // Read usernames from the PGN headers.

            displayPlayers(chess.header());

            buildGamePositions(chess);

            if (positions.length === 0) {

                throw new Error(
                    "No moves found in this PGN."
                );
            }

            moveResults = [];

            bestMoveVisible = false;

            const scores = [];

            /* STEP 2: ANALYZE EVERY POSITION */

            for (
                let i = 0;
                i < fens.length;
                i++
            ) {

                status.textContent =
                    `Stockfish analyzing ${i + 1} of ${fens.length}...`;

                const result =
                    await evaluatePosition(fens[i]);

                const score =
                    whiteScore(
                        result.score,
                        fens[i]
                    );

                scores.push(score);

                moveResults.push({

                    san: i === 0
                        ? "Start"
                        : positions[i - 1].san,

                    score: score,

                    bestMove: result.bestMove,

                    classification:
                        i === 0 ? "START" : "Pending",

                    isBook: false,

                    isBest: false,

                    loss: 0,

                    improvement: 0
                });
            }

            /* STEP 3: CHECK OPENING DATABASE */

            let stillInBook = true;

            for (
                let i = 1;
                i < moveResults.length;
                i++
            ) {

                if (!stillInBook) break;

                status.textContent =
                    `Checking opening database: move ${i}...`;

                const playedMove =
                    positions[i - 1];

                const playedUci =
                    playedMove.from +
                    playedMove.to +
                    (playedMove.promotion || "");

                const isBook =
                    await checkBookMove(
                        fens[i - 1],
                        playedUci
                    );

                moveResults[i].isBook =
                    isBook;

                if (!isBook) {

                    stillInBook = false;
                }
            }

            /* STEP 4: CLASSIFY EVERY MOVE */

            for (
                let i = 1;
                i < moveResults.length;
                i++
            ) {

                const playedMove =
                    positions[i - 1];

                const playedUci =
                    playedMove.from +
                    playedMove.to +
                    (playedMove.promotion || "");

                const engineBestMove =
                    moveResults[i - 1].bestMove;

                const isBest =
                    engineBestMove === playedUci;

                moveResults[i].isBest =
                    isBest;

                const moverSign =
                    playedMove.color === "w"
                        ? 1
                        : -1;

                const sideScoreBefore =
                    scores[i - 1] * moverSign;

                const sideScoreAfter =
                    scores[i] * moverSign;

                const expectedBefore =
                    expectedPoints(sideScoreBefore);

                const expectedAfter =
                    expectedPoints(sideScoreAfter);

                const loss = Math.min(
                    1,
                    Math.max(
                        0,
                        expectedBefore - expectedAfter
                    )
                );

                const improvement =
                    sideScoreAfter - sideScoreBefore;

                moveResults[i].loss = loss;

                moveResults[i].improvement =
                    improvement;

                /* BRILLIANT MOVE */

                const brilliant =
                    !moveResults[i].isBook &&
                    loss <= 0.02 &&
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
                    loss <= 0.05 &&
                    (
                        onlyLegalMove ||
                        (
                            improvement >= 0.30 &&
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
                    loss >= 0.02;

                /* FINAL CLASSIFICATION */

                moveResults[i].classification =
                    classifyMove({

                        loss: loss,

                        isBook:
                            moveResults[i].isBook,

                        isBest: isBest,

                        brilliant: brilliant,

                        great: great,

                        missedWin: missedWin
                    });
            }

            /* STEP 5: DISPLAY RESULTS */

            showPosition(0);

            status.textContent =
                "Analysis complete! Player information and game review ready.";

        } catch (error) {

            console.error(error);

            status.textContent =
                "Analysis failed: " + error.message;

        } finally {

            analysisRunning = false;

            analyzeBtn.disabled = false;
        }
    }
);

/* =========================================
   INITIALIZE
========================================= */

drawBoard(new Chess(), 0);

startEngine();
