document.addEventListener('DOMContentLoaded', () => {
    const unassignedList = document.getElementById('unassigned-list');
    const tasksContainer = document.getElementById('tasks-container');
    const btnSave = document.getElementById('btn-save');
    const btnPrint = document.getElementById('btn-print');
    const btnAddTask = document.getElementById('btn-add-task');
    const newTaskInput = document.getElementById('new-task-name');

    let allStudents = []; // Master list from seating data
    let cleaningTasks = []; // Array of { id, name, assignedStudents: [] }
    let draggedTask = null; // Track which task is being dragged

    // Load Data
    function loadData() {
        console.log('Loading data...');
        try {
            // 1. Load Master Roster from Seating Data
            const seatingData = localStorage.getItem('classroomSeatingData');
            console.log('Seating Data:', seatingData);

            if (seatingData) {
                const parsed = JSON.parse(seatingData);
                const rosterText = parsed.roster || '';
                allStudents = rosterText.split(/\n|,/).map(s => s.trim()).filter(s => s.length > 0);
                console.log('Parsed Students:', allStudents);
            }

            // 2. Load Cleaning Data
            const cleaningData = localStorage.getItem('classroomCleaningData');
            if (cleaningData) {
                cleaningTasks = JSON.parse(cleaningData);
            } else {
                // Default tasks example
                cleaningTasks = [
                    { id: 'task-1', name: 'Sweeping', assignedStudents: [] },
                    { id: 'task-2', name: 'Blackboard', assignedStudents: [] },
                    { id: 'task-3', name: 'Trash', assignedStudents: [] }
                ];
            }
            console.log('Cleaning Tasks:', cleaningTasks);

            renderAll();
        } catch (e) {
            console.error('Error loading data:', e);
        }
    }

    function renderAll() {
        try {
            renderTasks();
            renderUnassigned();
        } catch (e) {
            console.error('Error rendering:', e);
        }
    }

    function renderUnassigned() {
        unassignedList.innerHTML = '';

        // Find students who are NOT in any task
        const assignedSet = new Set();
        cleaningTasks.forEach(task => {
            task.assignedStudents.forEach(s => assignedSet.add(s));
        });

        const unassigned = allStudents.filter(s => !assignedSet.has(s));

        unassigned.forEach(studentName => {
            const el = createStudentElement(studentName);
            unassignedList.appendChild(el);
        });
    }

    function renderTasks() {
        tasksContainer.innerHTML = '';

        cleaningTasks.forEach(task => {
            const taskEl = document.createElement('div');
            taskEl.classList.add('task-card');
            taskEl.dataset.id = task.id;
            taskEl.draggable = true;

            // Task drag events for reordering
            taskEl.addEventListener('dragstart', (e) => {
                draggedTask = task.id;
                taskEl.classList.add('dragging');
                // Set a different data type to distinguish from student dragging
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('task-id', task.id);
            });

            taskEl.addEventListener('dragend', () => {
                taskEl.classList.remove('dragging');
                draggedTask = null;
            });

            taskEl.addEventListener('dragover', (e) => {
                // Only allow task reordering if dragging a task
                if (draggedTask) {
                    e.preventDefault();
                    taskEl.classList.add('drag-over-task');
                }
            });

            taskEl.addEventListener('dragleave', () => {
                taskEl.classList.remove('drag-over-task');
            });

            taskEl.addEventListener('drop', (e) => {
                taskEl.classList.remove('drag-over-task');
                const droppedTaskId = e.dataTransfer.getData('task-id');

                if (droppedTaskId && droppedTaskId !== task.id) {
                    e.preventDefault();
                    e.stopPropagation();
                    // Reorder tasks
                    const draggedIndex = cleaningTasks.findIndex(t => t.id === droppedTaskId);
                    const targetIndex = cleaningTasks.findIndex(t => t.id === task.id);

                    if (draggedIndex !== -1 && targetIndex !== -1) {
                        const [draggedTaskObj] = cleaningTasks.splice(draggedIndex, 1);
                        cleaningTasks.splice(targetIndex, 0, draggedTaskObj);
                        renderAll();
                    }
                }
            });

            const header = document.createElement('div');
            header.classList.add('task-header');

            const title = document.createElement('h3');
            title.textContent = task.name;

            // Add student count badge
            const countBadge = document.createElement('span');
            countBadge.classList.add('student-count-badge');
            countBadge.textContent = task.assignedStudents.length;
            title.appendChild(countBadge);

            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = '×';
            deleteBtn.classList.add('btn-delete-task');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTask(task.id);
            });

            header.appendChild(title);
            header.appendChild(deleteBtn);
            taskEl.appendChild(header);

            const slots = document.createElement('div');
            slots.classList.add('task-slots');

            // Drag Drop Events for Task Zone (for students)
            slots.addEventListener('dragover', (e) => {
                // Only handle student drops, not task reordering
                if (!draggedTask) {
                    e.preventDefault();
                    slots.classList.add('drag-over');
                }
            });

            slots.addEventListener('dragleave', () => {
                slots.classList.remove('drag-over');
            });

            slots.addEventListener('drop', (e) => {
                // Only handle student drops
                if (!draggedTask) {
                    handleDropOnTask(e, task.id);
                }
            });

            task.assignedStudents.forEach(studentName => {
                const studentEl = createStudentElement(studentName);
                slots.appendChild(studentEl);
            });

            taskEl.appendChild(slots);
            tasksContainer.appendChild(taskEl);
        });
    }

    function createStudentElement(studentName) {
        const el = document.createElement('div');
        el.classList.add('student-item');
        el.textContent = studentName;
        el.draggable = true;
        el.dataset.name = studentName;

        el.addEventListener('dragstart', (e) => {
            e.stopPropagation(); // Prevent task drag from triggering
            e.dataTransfer.setData('text/plain', studentName);
            e.dataTransfer.effectAllowed = 'move';
            el.classList.add('dragging');
        });

        el.addEventListener('dragend', () => {
            el.classList.remove('dragging');
        });

        return el;
    }

    // Actions
    function addTask() {
        const name = newTaskInput.value.trim();
        if (!name) return;

        const newTask = {
            id: 'task-' + Date.now(),
            name: name,
            assignedStudents: []
        };
        cleaningTasks.push(newTask);
        newTaskInput.value = '';
        renderAll();
    }

    function deleteTask(taskId) {
        console.log('Delete clicked for:', taskId);
        cleaningTasks = cleaningTasks.filter(t => t.id !== taskId);
        renderAll();
    }

    function saveData() {
        localStorage.setItem('classroomCleaningData', JSON.stringify(cleaningTasks));
        alert('Cleaning Schedule Saved!');
    }

    function handleDropOnTask(e, taskId) {
        console.log('Drop on task:', taskId);
        e.preventDefault();
        e.stopPropagation();
        const slots = e.currentTarget;
        slots.classList.remove('drag-over');

        const studentName = e.dataTransfer.getData('text/plain');
        console.log('Dropped data:', studentName);

        if (!studentName) return;

        // Remove from any other task first
        cleaningTasks.forEach(t => {
            t.assignedStudents = t.assignedStudents.filter(s => s !== studentName);
        });

        // Add to this task
        const task = cleaningTasks.find(t => t.id === taskId);
        if (task) {
            task.assignedStudents.push(studentName);
        }

        renderAll();
    }

    // Allow dropping back to unassigned list
    unassignedList.addEventListener('dragover', (e) => {
        if (!draggedTask) {
            e.preventDefault();
            unassignedList.classList.add('drag-over');
        }
    });

    unassignedList.addEventListener('dragleave', () => {
        unassignedList.classList.remove('drag-over');
    });

    unassignedList.addEventListener('drop', (e) => {
        if (!draggedTask) {
            e.preventDefault();
            unassignedList.classList.remove('drag-over');
            const studentName = e.dataTransfer.getData('text/plain');
            console.log('Drop on unassigned:', studentName);

            // Remove from tasks
            cleaningTasks.forEach(t => {
                t.assignedStudents = t.assignedStudents.filter(s => s !== studentName);
            });

            renderAll();
        }
    });

    // Event Listeners
    btnSave.addEventListener('click', saveData);
    btnAddTask.addEventListener('click', addTask);
    btnPrint.addEventListener('click', () => window.print());

    // Init
    loadData();
});
