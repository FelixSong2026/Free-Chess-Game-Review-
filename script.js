
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

/* =========================================
   FREE CHESS REVIEW
   Stockfish 19 + Lichess Opening Explorer
   Chess.com-style Move Classifications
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
   START STOCKFISH
========================================= */

function startEngine() {
    try {
        engine = new Worker("./stockfish-19-lite-single.js");

        engine.onmessage = function(event) {
            const message = String(event.data);

            if (message === "uciok") {
                engine.postMessage("isready");
            }

            if (message === "readyok") {
                engineReady = true;
                status.textContent = "Stockfish 19 is ready!";
            }

            if (activeRequest && message.startsWith("info ")) {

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
                        Number(mate[1]) > 0 ? 100 : -100;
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
            score: 0
        };

        engine.postMessage("position fen " + fen);
        engine.postMessage("go depth 10");
    });
}

/* Convert engine evaluation to White's perspective. */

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
            throw new Error("Opening database unavailable.");
        }

        const data = await response.json();

        if (!Array.isArray(data.moves)) {
            return false;
        }

        return data.moves.some(move =>
            move.uci === playedUci
        );

    } catch (error) {

        console.warn("Opening database error:", error);
        return false;
    }
}

/* =========================================
   CHESSBOARD
========================================= */

function drawBoard(chess, moveIndex = currentIndex) {

    board.innerHTML = "";

    const position = chess.board();

    // Get the move that led to the currently displayed position.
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

            // Show the classification badge beside the moved piece.
            if (
                lastMove &&
                lastResult &&
                lastClassification &&
                lastClassification.symbol &&
                squareName === lastMove.to
            ) {

                const badge = document.createElement("span");

                badge.className = "move-evaluation-badge";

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
                    background: lastClassification.color,
                    color: "#ffffff",
                    border: "2px solid rgba(255,255,255,0.95)",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.55)",
                    fontFamily: "Arial, sans-serif",
                    fontSize: lastClassification.symbol.length > 1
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
}

/* =========================================
   BRILLIANT MOVE DETECTION
========================================= */

function isBrilliantMove(fen, playedMove, loss) {

    if (loss > 0.15) return false;

    // A potential sacrifice must be a piece sacrifice.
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

        // Check whether the opponent can capture
        // the moved piece on its destination square.

        const opponentMoves = after.moves({
            verbose: true
        });

        return opponentMoves.some(move =>
            move.to === playedMove.to &&
            move.captured
        );

    } catch (error) {
        return false;
    }
}

/* =========================================
   MOVE CLASSIFICATIONS
========================================= */

function classifyMove(
    loss,
    improvement,
    isBook,
    isBest,
    brilliant,
    missedWin
) {

    // Opening database takes priority.
    if (isBook) return "BOOK";

    // Actual engine's top move.
    if (isBest) return "BEST";

    // Sound potential sacrifice.
    if (brilliant) return "BRILLIANT";

    // Approximation of a missed winning opportunity.
    if (missedWin) return "MISS";

    // Strong improvement in the position.
    if (improvement >= 0.30 && loss <= 0.15) {
        return "GREAT";
    }

    if (loss <= 0.15) return "EXCELLENT";

    if (loss <= 0.30) return "GOOD";

    if (loss <= 0.60) return "INACCURACY";

    if (loss <= 1.50) return "MISTAKE";

    return "BLUNDER";
}

/* =========================================
   SHOW A POSITION
========================================= */

function showPosition(index) {

    if (index < 0 || index >= fens.length) {
        return;
    }

    currentIndex = index;

    const chess = new Chess(fens[index]);

    drawBoard(chess, index);

    const result = moveResults[index];

    evaluation.textContent = result
        ? "Evaluation: " + result.score.toFixed(2)
        : "Evaluation: --";

    bestMove.textContent = result
        ? "Best Move: " + result.bestMove
        : "Best Move: --";

    status.textContent =
        index === 0
            ? "Starting position"
            : "Position after " + index + " moves";

    displayMoves();
}

/* =========================================
   DISPLAY CHESS.COM-STYLE MOVE SYMBOLS
========================================= */

function displayMoves() {

    moveList.innerHTML = "";

    if (moveResults.length === 0) {
        moveList.textContent =
            "Move list will appear here.";

        return;
    }

    // Navigation buttons.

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

    next.disabled =
        currentIndex >= positions.length;

    next.onclick = () => {
        showPosition(currentIndex + 1);
    };

    navigation.append(previous, next);

    moveList.appendChild(navigation);

    // Move list.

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

        // Move number.

        const number = document.createElement("span");

        number.className = "move-number";

        number.textContent =
            `${moveNumber}${side}`;

        // SAN notation.

        const notation = document.createElement("span");

        notation.className = "move-notation";
        notation.textContent = result.san;

        // Classification symbol.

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
            (result.loss !== undefined
                ? ` (Loss: ${result.loss.toFixed(2)})`
                : "");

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

    // Preserve custom starting positions from PGN.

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

analyzeBtn.addEventListener("click", async function() {

    const file = pgnFile.files[0];

    if (!file) {
        status.textContent =
            "Please upload a PGN file.";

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

        status.textContent = "Loading PGN...";

        const pgn = await file.text();

        const chess = new Chess();

        chess.loadPgn(pgn);

        buildGamePositions(chess);

        if (positions.length === 0) {
            throw new Error("No moves found in this PGN.");
        }

        moveResults = [];

        const scores = [];

        /* STEP 1: ANALYZE EVERY POSITION */

        for (let i = 0; i < fens.length; i++) {

            status.textContent =
                `Stockfish analyzing ${i + 1} of ${fens.length}...`;

            const result =
                await evaluatePosition(fens[i]);

            scores.push(
                whiteScore(result.score, fens[i])
            );

            moveResults.push({

                san: i === 0
                    ? "Start"
                    : positions[i - 1].san,

                score: scores[i],

                bestMove: result.bestMove,

                classification:
                    i === 0 ? "START" : "Pending",

                isBook: false,
                isBest: false,
                loss: 0
            });
        }

        /* STEP 2: CHECK OPENING DATABASE */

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

        /* STEP 3: CLASSIFY EVERY MOVE */

        for (let i = 1; i < moveResults.length; i++) {

            const playedMove = positions[i - 1];

            const playedUci =
                playedMove.from +
                playedMove.to +
                (playedMove.promotion || "");

            const engineBestMove =
                moveResults[i - 1].bestMove;

            const isBest =
                engineBestMove === playedUci;

            moveResults[i].isBest = isBest;

            // All evaluations are from White's perspective.

            const whiteMoved = i % 2 === 1;

            const improvement = whiteMoved
                ? scores[i] - scores[i - 1]
                : scores[i - 1] - scores[i];

            const loss = Math.max(0, -improvement);

            moveResults[i].loss = loss;

            // Approximate a missed win: the moving side was clearly
            // winning before the move but loses most of that advantage.

            const sideScoreBefore = whiteMoved
                ? scores[i - 1]
                : -scores[i - 1];

            const sideScoreAfter = whiteMoved
                ? scores[i]
                : -scores[i];

            const missedWin =
                sideScoreBefore >= 2.0 &&
                sideScoreAfter < 1.0 &&
                loss >= 0.8;

            // Detect a potential sound sacrifice.

            const brilliant = !isBest &&
                !moveResults[i].isBook &&
                isBrilliantMove(
                    fens[i - 1],
                    playedMove,
                    loss
                );

            moveResults[i].classification =
                classifyMove(
                    loss,
                    improvement,
                    moveResults[i].isBook,
                    isBest,
                    brilliant,
                    missedWin
                );
        }

        /* STEP 4: DISPLAY RESULTS */

        showPosition(0);

        status.textContent =
            "Analysis complete! Stockfish 19 + Opening Book.";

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
   INITIALIZE
========================================= */

drawBoard(new Chess(), 0);

startEngine();
