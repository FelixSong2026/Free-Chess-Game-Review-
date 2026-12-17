
const pgnFile = document.getElementById("pgnFile");
const analyzeBtn = document.getElementById("analyzeBtn");

const status = document.getElementById("status");
const evaluation = document.getElementById("evaluation");
const bestMove = document.getElementById("bestMove");
const moveList = document.getElementById("moveList");
const board = document.getElementById("board");

// Starting chess position
const startingPosition = [
    ["♜","♞","♝","♛","♚","♝","♞","♜"],
    ["♟","♟","♟","♟","♟","♟","♟","♟"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["♙","♙","♙","♙","♙","♙","♙","♙"],
    ["♖","♘","♗","♕","♔","♗","♘","♖"]
];

// Draw chessboard
function drawBoard() {
    board.innerHTML = "";

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement("div");

            square.className =
                "square " +
                ((row + col) % 2 === 0 ? "light" : "dark");

            if (startingPosition[row][col]) {
                const piece = document.createElement("span");
                piece.className = "piece";
                piece.textContent = startingPosition[row][col];
                square.appendChild(piece);
            }

            board.appendChild(square);
        }
    }
}

// Stockfish engine
let engine = null;
let engineReady = false;
let currentAnalysis = false;

function startEngine() {
    try {
        engine = new Worker("./stockfish-19-lite-single.js");

        engine.onmessage = function(event) {
            const message = String(event.data);

            console.log("Stockfish:", message);

            if (message === "uciok") {
                engine.postMessage("isready");
            }

            if (message === "readyok") {
                engineReady = true;
                status.textContent =
                    "Stockfish 19 is ready!";
            }

            if (message.startsWith("info ") &&
                message.includes(" score cp ")) {
                const match = message.match(/score cp (-?\d+)/);

                if (match && currentAnalysis) {
                    const score = Number(match[1]) / 100;
                    evaluation.textContent =
                        "Evaluation: " + score.toFixed(2);
                }
            }

            if (message.startsWith("bestmove ")) {
                const move = message.split(" ")[1];

                if (currentAnalysis) {
                    bestMove.textContent =
                        "Best Move: " + move;

                    status.textContent =
                        "Engine analysis complete!";

                    currentAnalysis = false;
                }
            }
        };

        engine.onerror = function() {
            engineReady = false;
            status.textContent =
                "Engine loading failed. Check engine files.";
        };

        engine.postMessage("uci");

    } catch (error) {
        status.textContent =
            "Could not start Stockfish.";
    }
}

// Read PGN moves
function parsePGN(pgn) {
    let moves = pgn
        .replace(/\[[^\]]*\]/g, "")
        .replace(/\{[^}]*\}/g, "")
        .replace(/;[^\n]*/g, "")
        .replace(/\([^)]*\)/g, "")
        .replace(/\$\d+/g, "")
        .replace(/\d+\.(\.\.)?/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    moves = moves.replace(
        /\s*(1-0|0-1|1\/2-1\/2|\*)\s*$/,
        ""
    );

    return moves.split(" ").filter(Boolean);
}

// Analyze uploaded PGN
analyzeBtn.addEventListener("click", () => {
    const file = pgnFile.files[0];

    if (!file) {
        status.textContent =
            "Please upload a PGN file first.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pgn")) {
        status.textContent =
            "Please select a PGN file.";
        return;
    }

    if (!engineReady) {
        status.textContent =
            "Please wait for Stockfish to load.";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(event) {
        const pgn = event.target.result;
        const moves = parsePGN(pgn);

        if (moves.length === 0) {
            status.textContent = "No chess moves found.";
            return;
        }

        status.textContent =
            "PGN loaded! Testing Stockfish on the starting position.";

        moveList.textContent = moves
            .map((move, index) => {
                return `${index + 1}. ${move}`;
            })
            .join("  ");

        evaluation.textContent = "Evaluation: Calculating...";
        bestMove.textContent = "Best Move: Calculating...";

        currentAnalysis = true;

        engine.postMessage("stop");
        engine.postMessage("position startpos");
        engine.postMessage("go depth 10");
    };

    reader.onerror = function() {
        status.textContent = "Could not read this PGN file.";
    };

    reader.readAsText(file);
});

// Start everything
drawBoard();
startEngine();
