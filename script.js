
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

/* =====================================
   FREE CHESS REVIEW
===================================== */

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
let currentIndex = 0;
let moveResults = [];

/* =====================================
   STOCKFISH ENGINE
===================================== */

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
                const cp = message.match(/score cp (-?\d+)/);
                const mate = message.match(/score mate (-?\d+)/);

                if (cp) {
                    activeRequest.score =
                        Number(cp[1]) / 100;
                }

                if (mate) {
                    activeRequest.score =
                        Number(mate[1]) > 0 ? 100 : -100;
                }
            }

            if (activeRequest && message.startsWith("bestmove ")) {
                const request = activeRequest;
                activeRequest = null;

                request.resolve({
                    score: request.score,
                    bestMove: message.split(" ")[1]
                });
            }
        };

        engine.onerror = function() {
            engineReady = false;
            status.textContent = "Stockfish failed to load.";
        };

        engine.postMessage("uci");

    } catch (error) {
        status.textContent = "Could not start Stockfish.";
        console.error(error);
    }
}

/* =====================================
   ENGINE EVALUATION
===================================== */

function evaluatePosition(fen) {
    return new Promise((resolve, reject) => {

        if (!engineReady || !engine) {
            reject(new Error("Stockfish is not ready."));
            return;
        }

        if (activeRequest) {
            reject(new Error("Engine is busy."));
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

function whiteScore(score, fen) {
    const sideToMove = fen.split(" ")[1];

    return sideToMove === "w" ? score : -score;
}

/* =====================================
   CHESSBOARD
===================================== */

function drawBoard(chess) {

    board.innerHTML = "";

    const pieces = {
        w: {
            k: "♔",
            q: "♕",
            r: "♖",
            b: "♗",
            n: "♘",
            p: "♙"
        },

        b: {
            k: "♚",
            q: "♛",
            r: "♜",
            b: "♝",
            n: "♞",
            p: "♟"
        }
    };

    const position = chess.board();

    // Black at top, White at bottom.
    for (let row = 0; row < 8; row++) {

        for (let col = 0; col < 8; col++) {

            const square = document.createElement("div");

            square.className =
                "square " +
                ((row + col) % 2 === 0 ? "light" : "dark");

            const piece = position[row][col];

            if (piece) {

                const symbol = document.createElement("span");

                symbol.className =
                    "piece " +
                    (piece.color === "w"
                        ? "piece-white"
                        : "piece-black");

                symbol.textContent =
                    pieces[piece.color][piece.type];

                square.appendChild(symbol);
            }

            // Rank coordinates
            if (col === 0) {

                const rank = document.createElement("span");

                rank.className = "square-coordinate";
                rank.textContent = 8 - row;

                square.appendChild(rank);
            }

            // File coordinates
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

/* =====================================
   MOVE NAVIGATION
===================================== */

function showPosition(index) {

    if (index < 0 || index > positions.length) {
        return;
    }

    currentIndex = index;

    const chess = new Chess();

    for (let i = 0; i < index; i++) {
        chess.move(positions[i].san);
    }

    drawBoard(chess);

    const result = moveResults[index];

    if (result) {

        evaluation.textContent =
            "Evaluation: " + result.score.toFixed(2);

        bestMove.textContent =
            "Best Move: " + result.bestMove;

    } else {

        evaluation.textContent = "Evaluation: Not analyzed";
        bestMove.textContent = "Best Move: --";
    }

    status.textContent =
        index === 0
            ? "Starting position"
            : "Position after " + index + " moves";

    displayMoves();
}

/* =====================================
   MOVE LIST
===================================== */

function displayMoves() {

    moveList.innerHTML = "";

    if (moveResults.length === 0) {
        moveList.textContent = "Move list will appear here.";
        return;
    }

    const navigation = document.createElement("div");

    navigation.className = "move-navigation";

    const previous = document.createElement("button");

    previous.textContent = "← Previous";
    previous.disabled = currentIndex === 0;

    previous.onclick = function() {
        showPosition(currentIndex - 1);
    };

    const next = document.createElement("button");

    next.textContent = "Next →";
    next.disabled = currentIndex >= positions.length;

    next.onclick = function() {
        showPosition(currentIndex + 1);
    };

    navigation.append(previous, next);
    moveList.appendChild(navigation);

    const list = document.createElement("div");

    list.className = "move-classifications";

    moveResults.forEach((result, index) => {

        if (index === 0) return;

        const item = document.createElement("button");

        item.className = "move-item";

        item.textContent =
            `${index}. ${result.san} — ${result.classification}`;

        if (index === currentIndex) {
            item.style.background = "#2563eb";
        }

        item.onclick = function() {
            showPosition(index);
        };

        list.appendChild(item);
    });

    moveList.appendChild(list);
}

/* =====================================
   MOVE CLASSIFICATION
===================================== */

function classifyMove(loss) {

    if (loss <= 0.05) return "Best";
    if (loss <= 0.15) return "Excellent";
    if (loss <= 0.30) return "Good";
    if (loss <= 0.60) return "Inaccuracy";
    if (loss <= 1.50) return "Mistake";

    return "Blunder";
}

/* =====================================
   PGN GAME ANALYSIS
===================================== */

analyzeBtn.addEventListener("click", async function() {

    const file = pgnFile.files[0];

    if (!file) {
        status.textContent = "Please upload a PGN file.";
        return;
    }

    if (!engineReady) {
        status.textContent = "Please wait for Stockfish.";
        return;
    }

    if (analysisRunning) return;

    try {

        analysisRunning = true;
        analyzeBtn.disabled = true;

        status.textContent = "Loading PGN...";

        const pgn = await file.text();

        const chess = new Chess();

        chess.loadPgn(pgn);

        positions = chess.history({ verbose: true });

        if (positions.length === 0) {
            throw new Error("No chess moves found in this PGN.");
        }

        // Build every position in the game.
        const replay = new Chess();

        const fens = [replay.fen()];

        for (const move of positions) {

            replay.move(move);

            fens.push(replay.fen());
        }

        moveResults = [];

        const scores = [];

        // Analyze each position.
        for (let i = 0; i < fens.length; i++) {

            status.textContent =
                `Analyzing position ${i + 1} of ${fens.length}...`;

            const result = await evaluatePosition(fens[i]);

            scores.push(
                whiteScore(result.score, fens[i])
            );

            moveResults.push({

                san: i === 0
                    ? "Start"
                    : positions[i - 1].san,

                score: scores[i],

                bestMove: result.bestMove,

                classification: "Pending"
            });
        }

        // Classify each played move.
        for (let i = 1; i < moveResults.length; i++) {

            const whiteMoved = i % 2 === 1;

            const improvement = whiteMoved
                ? scores[i] - scores[i - 1]
                : scores[i - 1] - scores[i];

            const loss = Math.max(0, -improvement);

            moveResults[i].loss = loss;

            moveResults[i].classification =
                classifyMove(loss);
        }

        showPosition(0);

        status.textContent = "Game analysis complete!";

    } catch (error) {

        console.error(error);

        status.textContent =
            "Analysis failed: " + error.message;

    } finally {

        analysisRunning = false;
        analyzeBtn.disabled = false;
    }
});

/* =====================================
   START WEBSITE
===================================== */

drawBoard(new Chess());

startEngine();
