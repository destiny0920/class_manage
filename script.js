document.addEventListener('DOMContentLoaded', () => {
    const seatingGrid = document.getElementById('seating-grid');
    const rosterInput = document.getElementById('roster-input');
    const btnImport = document.getElementById('btn-import');
    const btnRandomize = document.getElementById('btn-randomize');
    const btnSave = document.getElementById('btn-save');
    const btnPrint = document.getElementById('btn-print');
    const occupiedCountEl = document.getElementById('occupied-count');
    const btnPick = document.getElementById('btn-pick');
    const overlay = document.getElementById('pick-overlay');
    const pickedNameEl = document.getElementById('picked-student-name');
    const btnCloseOverlay = document.getElementById('btn-close-overlay');

    let students = [];
    let seatAssignments = new Array(42).fill(null);

    // Initialize Grid
    function initGrid() {
        seatingGrid.innerHTML = '';
        for (let i = 0; i < 42; i++) {
            const seat = document.createElement('div');
            seat.classList.add('seat');
            seat.dataset.index = i;

            const seatNum = document.createElement('span');
            seatNum.classList.add('seat-number');
            const row = Math.floor(i / 6) + 1;
            const col = (i % 6) + 1;
            seatNum.textContent = `${col}-${row}`;
            seat.appendChild(seatNum);

            // Drag Events
            seat.addEventListener('dragover', handleDragOver);
            seat.addEventListener('dragleave', handleDragLeave);
            seat.addEventListener('drop', handleDrop);
            seat.addEventListener('dragstart', handleSeatDragStart);
            seat.addEventListener('dragend', handleSeatDragEnd);

            seatingGrid.appendChild(seat);

            // Click to disable/enable
            seat.addEventListener('click', () => toggleSeat(i));
        }
    }

    function toggleSeat(index) {
        if (seatAssignments[index] === null) {
            seatAssignments[index] = '__DISABLED__';
        } else if (seatAssignments[index] === '__DISABLED__') {
            seatAssignments[index] = null;
        }
        // If occupied by student, do nothing
        renderSeats();
    }

    function renderSeats() {
        const seats = document.querySelectorAll('.seat');
        let occupiedCount = 0;

        seats.forEach((seat, index) => {
            // Clear existing content except number
            const seatNum = seat.querySelector('.seat-number');
            seat.innerHTML = '';
            seat.appendChild(seatNum);

            const student = seatAssignments[index];

            // Reset classes
            seat.classList.remove('occupied', 'disabled');

            if (student === '__DISABLED__') {
                seat.classList.add('disabled');
                seat.draggable = false;
            } else if (student) {
                seat.classList.add('occupied');
                seat.draggable = true;

                const nameSpan = document.createElement('span');
                nameSpan.classList.add('student-name');
                nameSpan.textContent = student;
                seat.appendChild(nameSpan);

                occupiedCount++;
            } else {
                seat.draggable = false;
            }
        });

        occupiedCountEl.textContent = occupiedCount;
    }

    function parseRoster() {
        const text = rosterInput.value.trim();
        if (!text) return;

        const lines = text.split(/\n|,/).map(s => s.trim()).filter(s => s.length > 0);

        // Clear existing assignments and list
        seatAssignments.fill(null);
        renderSeats();

        const listContainer = document.getElementById('unassigned-list');
        listContainer.innerHTML = '';
        students = []; // Clear master list

        lines.forEach((studentName) => {
            const studentEl = createStudentElement(studentName);
            listContainer.appendChild(studentEl);
            students.push(studentName);
        });

        updateStats();
    }

    function createStudentElement(studentName) {
        const studentEl = document.createElement('div');
        studentEl.classList.add('student-item');
        studentEl.textContent = studentName;
        studentEl.draggable = true;
        studentEl.dataset.name = studentName;

        studentEl.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('text/plain', studentName);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('source', 'list');
            studentEl.classList.add('dragging');
        });

        studentEl.addEventListener('dragend', () => {
            studentEl.classList.remove('dragging');
        });
        return studentEl;
    }

    function updateStats() {
        // Recalculate stats if needed
    }

    function randomizeSeats() {
        // Shuffle currently unassigned students
        for (let i = students.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [students[i], students[j]] = [students[j], students[i]];
        }

        // Fill empty seats
        for (let i = 0; i < 42; i++) {
            if (seatAssignments[i] === null && students.length > 0) {
                seatAssignments[i] = students.pop();
            }
        }

        renderSeats();

        // Update unassigned list UI (remaining students)
        const listContainer = document.getElementById('unassigned-list');
        listContainer.innerHTML = '';
        students.forEach(s => {
            listContainer.appendChild(createStudentElement(s));
        });
    }

    // Drag and Drop Handlers
    function handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        this.classList.add('drag-over');
    }

    function handleDragLeave(e) {
        this.classList.remove('drag-over');
    }

    function handleDrop(e) {
        if (e.stopPropagation) {
            e.stopPropagation();
        }
        this.classList.remove('drag-over');

        const targetIndex = parseInt(this.dataset.index);
        const sourceType = e.dataTransfer.getData('source');

        if (sourceType === 'list') {
            const studentName = e.dataTransfer.getData('text/plain');

            if (seatAssignments[targetIndex] === null) {
                seatAssignments[targetIndex] = studentName;

                // Remove from list
                const listContainer = document.getElementById('unassigned-list');
                const items = listContainer.querySelectorAll('.student-item');
                items.forEach(item => {
                    if (item.dataset.name === studentName) {
                        item.remove();
                    }
                });

                // Remove from local students array
                students = students.filter(s => s !== studentName);

                renderSeats();
            }
        } else if (sourceType === 'seat') {
            const sourceIndex = parseInt(e.dataTransfer.getData('index'));

            if (sourceIndex !== targetIndex) {
                // Swap logic
                const temp = seatAssignments[targetIndex];
                seatAssignments[targetIndex] = seatAssignments[sourceIndex];
                seatAssignments[sourceIndex] = temp;

                renderSeats();
            }
        }

        return false;
    }

    function handleSeatDragStart(e) {
        if (!this.classList.contains('occupied')) {
            e.preventDefault();
            return;
        }
        this.style.opacity = '0.4';
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('source', 'seat');
        e.dataTransfer.setData('index', this.dataset.index);
    }

    function handleSeatDragEnd(e) {
        this.style.opacity = '1';
        const seats = document.querySelectorAll('.seat');
        seats.forEach(seat => seat.classList.remove('drag-over'));
    }

    function pickRandomStudent() {
        const occupiedIndices = seatAssignments
            .map((student, index) => student ? index : -1)
            .filter(index => index !== -1);

        if (occupiedIndices.length === 0) {
            alert('No students assigned to seats!');
            return;
        }

        // Animation effect
        let count = 0;
        const maxCount = 20;
        const interval = setInterval(() => {
            // Clear previous highlights
            document.querySelectorAll('.seat').forEach(s => s.classList.remove('highlight'));

            // Random highlight
            const randIndex = occupiedIndices[Math.floor(Math.random() * occupiedIndices.length)];
            const seat = document.querySelector(`.seat[data-index="${randIndex}"]`);
            seat.classList.add('highlight');

            count++;
            if (count >= maxCount) {
                clearInterval(interval);
                finalizePick(occupiedIndices);
            }
        }, 100);
    }

    function finalizePick(occupiedIndices) {
        document.querySelectorAll('.seat').forEach(s => s.classList.remove('highlight'));

        const winnerIndex = occupiedIndices[Math.floor(Math.random() * occupiedIndices.length)];
        const winnerSeat = document.querySelector(`.seat[data-index="${winnerIndex}"]`);
        const winnerName = seatAssignments[winnerIndex];

        winnerSeat.classList.add('winner');

        // Show Overlay
        pickedNameEl.textContent = winnerName;
        overlay.classList.remove('hidden');

        // Confetti or sound could go here
    }

    function closeOverlay() {
        overlay.classList.add('hidden');
        document.querySelectorAll('.seat').forEach(s => s.classList.remove('winner'));
    }

    // Save and Load Data
    function saveData() {
        const data = {
            roster: rosterInput.value,
            students: students,
            assignments: seatAssignments
        };
        localStorage.setItem('classroomSeatingData', JSON.stringify(data));
        alert('Roster and Seating Chart Saved!');
    }

    function loadData() {
        const saved = localStorage.getItem('classroomSeatingData');
        if (saved) {
            const data = JSON.parse(saved);
            rosterInput.value = data.roster || '';
            students = data.students || [];
            seatAssignments = data.assignments || new Array(42).fill(null);

            // Re-render unassigned list
            const listContainer = document.getElementById('unassigned-list');
            listContainer.innerHTML = '';
            students.forEach(name => {
                listContainer.appendChild(createStudentElement(name));
            });

            renderSeats();
        }
    }

    // Event Listeners
    btnImport.addEventListener('click', parseRoster);
    btnRandomize.addEventListener('click', randomizeSeats);
    btnSave.addEventListener('click', saveData);
    btnPick.addEventListener('click', pickRandomStudent);
    btnCloseOverlay.addEventListener('click', closeOverlay);
    btnPrint.addEventListener('click', () => window.print());

    // Initialize
    initGrid();
    loadData();
});
