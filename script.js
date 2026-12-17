
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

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
let positions = [];
let currentIndex = 0;
let moveResults = [];

// Start Stockfish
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
                    activeRequest.score = Number(cp[1]) / 100;
                } else if (mate) {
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
    }
}

let activeRequest = null;

function evaluatePosition(fen) {
    return new Promise((resolve, reject) => {
        if (!engineReady || !engine) {
            reject(new Error("Stockfish is not ready."));
            return;
        }

        if (activeRequest) {
            reject(new Error("Engine is already busy."));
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

// Convert engine score to White's perspective
function whiteScore(score, fen) {
    const sideToMove = fen.split(" ")[1];
    return sideToMove === "w" ? score : -score;
}

// Draw chessboard
function drawBoard(chess) {
    board.innerHTML = "";

    const pieces = {
        w: {
            k: "♔", q: "♕", r: "♖",
            b: "♗", n: "♘", p: "♙"
        },
        b: {
            k: "♚", q: "♛", r: "♜",
            b: "♝", n: "♞", p: "♟"
        }
    };

    const position = chess.board();

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement("div");

            square.className =
                "square " +
                ((row + col) % 2 === 0 ? "light" : "dark");

            const piece = position[row][col];

            if (piece) {
                const symbol = document.createElement("span");
                symbol.className = "piece";
                symbol.textContent = pieces[piece.color][piece.type];
                square.appendChild(symbol);
            }

            board.appendChild(square);
        }
    }
}

// Show a selected game position
function showPosition(index) {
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
        index === 0 ? "Starting position" :
        "Position after " + index + " moves";
}

// Display move navigation
function displayMoves() {
    moveList.innerHTML = "";

    const navigation = document.createElement("div");
    navigation.className = "move-navigation";

    const previous = document.createElement("button");
    previous.textContent = "← Previous";
    previous.disabled = currentIndex === 0;
    previous.onclick = () => showPosition(currentIndex - 1);

    const next = document.createElement("button");
    next.textContent = "Next →";
    next.disabled = currentIndex >= positions.length;
    next.onclick = () => showPosition(currentIndex + 1);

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

        item.onclick = () => showPosition(index);
        list.appendChild(item);
    });

    moveList.appendChild(list);
}

// Classify moves using evaluation loss
function classifyMove(loss) {
    if (loss <= 0.05) return "Best";
    if (loss <= 0.15) return "Excellent";
    if (loss <= 0.30) return "Good";
    if (loss <= 0.60) return "Inaccuracy";
    if (loss <= 1.50) return "Mistake";
    return "Blunder";
}

// Upload and load PGN
analyzeBtn.addEventListener("click", async () => {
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
        const pgn = await file.text();
        const chess = new Chess();

        chess.loadPgn(pgn);

        positions = chess.history({ verbose: true });

        if (positions.length === 0) {
            status.textContent = "No moves found in this PGN.";
            return;
        }

        const replay = new Chess();
        const fens = [replay.fen()];

        for (const move of positions) {
            replay.move(move);
            fens.push(replay.fen());
        }

        moveResults = [];
        analysisRunning = true;
        analyzeBtn.disabled = true;

        status.textContent = "Preparing game analysis...";

        const scores = [];

        for (let i = 0; i < fens.length; i++) {
            status.textContent =
                `Analyzing position ${i + 1} of ${fens.length}...`;

            const result = await evaluatePosition(fens[i]);

            scores.push(
                whiteScore(result.score, fens[i])
            );

            moveResults.push({
                san: i === 0 ? "Start" : positions[i - 1].san,
                score: scores[i],
                bestMove: result.bestMove,
                classification: "Pending"
            });
        }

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
        displayMoves();

        status.textContent =
            "Game analysis complete!";

    } catch (error) {
        console.error(error);
        status.textContent =
            "PGN analysis failed: " + error.message;
    } finally {
        analysisRunning = false;
        analyzeBtn.disabled = false;
    }
});

// Initial board and engine
drawBoard(new Chess());
startEngine();
