
const pgnFile = document.getElementById("pgnFile");
const analyzeBtn = document.getElementById("analyzeBtn");

const status = document.getElementById("status");
const evaluation = document.getElementById("evaluation");
const bestMove = document.getElementById("bestMove");
const moveList = document.getElementById("moveList");
const board = document.getElementById("board");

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

analyzeBtn.addEventListener("click", () => {
    const file = pgnFile.files[0];

    if (!file) {
        status.textContent = "Please upload a PGN file first.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pgn")) {
        status.textContent = "Please select a PGN file.";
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

        status.textContent = "PGN loaded successfully!";
        evaluation.textContent =
            "Evaluation: Stockfish not connected yet";

        bestMove.textContent =
            "Best Move: Coming soon";

        moveList.textContent = moves
            .map((move, index) => {
                return `${index + 1}. ${move}`;
            })
            .join("  ");
    };

    reader.onerror = function() {
        status.textContent = "Could not read this file.";
    };

    reader.readAsText(file);
});

drawBoard();
