document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const taskForm = document.getElementById('task-form');
    const taskTitleInput = document.getElementById('task-title');
    const taskSubjectInput = document.getElementById('task-subject');
    const taskDueDateInput = document.getElementById('task-due-date');
    const taskDueTimeInput = document.getElementById('task-due-time');
    const subjectDatalist = document.getElementById('subject-list');
    const taskListContainer = document.getElementById('task-list-container');
    const timelineContainer = document.getElementById('timeline-container');
    const noTasksMessage = document.getElementById('no-tasks-message');
    
    // View switcher elements
    const listView = document.getElementById('list-view');
    const timelineView = document.getElementById('timeline-view');
    const listViewBtn = document.getElementById('list-view-btn');
    const timelineViewBtn = document.getElementById('timeline-view-btn');

    // Modal elements
    const editModal = document.getElementById('edit-modal');
    const editTaskForm = document.getElementById('edit-task-form');
    const editTaskId = document.getElementById('edit-task-id');
    const editTaskTitle = document.getElementById('edit-task-title');
    const editTaskSubject = document.getElementById('edit-task-subject');
    const editTaskDueDate = document.getElementById('edit-task-due-date');
    const editTaskDueTime = document.getElementById('edit-task-due-time');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');

    // App State
    let tasks = JSON.parse(localStorage.getItem('studyTasks')) || [];

    // --- LOCAL STORAGE ---
    const saveTasks = () => {
        localStorage.setItem('studyTasks', JSON.stringify(tasks));
    };
    
    // --- HELPERS ---
    const formatDisplayDateTime = (task) => {
        let dateStr = new Date(task.dueDate).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
        if (task.dueTime) {
            const [hours, minutes] = task.dueTime.split(':');
            let hours12 = parseInt(hours) % 12 || 12;
            const ampm = parseInt(hours) >= 12 ? 'PM' : 'AM';
            const minutesPadded = minutes.padStart(2, '0');
            dateStr += ` at ${hours12}:${minutesPadded} ${ampm}`;
        }
        return dateStr;
    };

    // --- RENDERING ---
    const render = () => {
        renderTaskList();
        renderTimeline();
        updateSubjectsDatalist();
        checkEmptyState();
    };

    const checkEmptyState = () => {
        if (tasks.length === 0) {
            noTasksMessage.classList.remove('hidden');
            taskListContainer.classList.add('hidden');
            timelineContainer.classList.add('hidden');
        } else {
            noTasksMessage.classList.add('hidden');
            taskListContainer.classList.remove('hidden');
            timelineContainer.classList.remove('hidden');
        }
    };
    
    const renderTaskList = () => {
        taskListContainer.innerHTML = '';
        if (tasks.length === 0) return;

        const sortedTasks = [...tasks].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

        sortedTasks.forEach(task => {
            const taskEl = document.createElement('div');
            const isCompleted = task.completed;
            const dueDateTime = new Date(`${task.dueDate}T${task.dueTime || '00:00'}`);
            const timeLeft = dueDateTime - new Date();
            
            let reminderClass = '';
            let reminderText = '';
            if (!isCompleted) {
                if (timeLeft < 0) {
                    reminderClass = 'border-red-500';
                    reminderText = `<span class="text-xs font-semibold text-red-600">Overdue</span>`;
                } else if (timeLeft < 48 * 60 * 60 * 1000) { // Under 48 hours
                    const hoursLeft = Math.ceil(timeLeft / (1000 * 60 * 60));
                    reminderClass = 'border-yellow-500';
                    reminderText = `<span class="text-xs font-semibold text-yellow-600">Due in ${hoursLeft} hour(s)</span>`;
                } else {
                    const daysLeft = Math.ceil(timeLeft / (1000 * 60 * 60 * 24));
                    reminderText = `<span class="text-xs text-slate-500">Due in ${daysLeft} day(s)</span>`;
                }
            }

            taskEl.className = `p-4 bg-slate-50 rounded-lg flex items-center justify-between transition border-l-4 ${isCompleted ? 'border-green-500' : reminderClass}`;
            taskEl.innerHTML = `
                <div class="flex items-center">
                    <input type="checkbox" data-id="${task.id}" class="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer" ${isCompleted ? 'checked' : ''}>
                    <div class="ml-4">
                        <p class="font-semibold ${isCompleted ? 'completed' : ''}">${task.title}</p>
                        <p class="text-sm text-slate-600">${task.subject} - Due: ${formatDisplayDateTime(task)}</p>
                        ${reminderText}
                    </div>
                </div>
                <div class="space-x-2">
                    <button data-id="${task.id}" class="edit-btn text-slate-500 hover:text-blue-600 transition"><i class="fas fa-edit"></i></button>
                    <button data-id="${task.id}" class="delete-btn text-slate-500 hover:text-red-600 transition"><i class="fas fa-trash"></i></button>
                </div>
            `;
            taskListContainer.appendChild(taskEl);
        });
    };
    
    const renderTimeline = () => {
        timelineContainer.innerHTML = '';
        if(tasks.length === 0) return;

        const subjectGroups = tasks.reduce((acc, task) => {
            (acc[task.subject] = acc[task.subject] || []).push(task);
            return acc;
        }, {});

        const today = new Date();
        today.setHours(0,0,0,0);
        const startDate = new Date(today);

        // Build header
        let headerHTML = '<div class="timeline-header">Subject</div>';
        for(let i=0; i<30; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            headerHTML += `<div class="timeline-header">${date.getDate()}<br>${date.toLocaleString('en-US', {weekday: 'short'}).charAt(0)}</div>`;
        }

        let bodyHTML = '';
        const subjectColors = {};
        const colors = ['#3b82f6', '#10b981', '#ef4444', '#f97316', '#8b5cf6', '#ec4899'];
        let colorIndex = 0;

        Object.keys(subjectGroups).sort().forEach(subject => {
            if(!subjectColors[subject]){
                subjectColors[subject] = colors[colorIndex % colors.length];
                colorIndex++;
            }

            bodyHTML += `<div class="timeline-subject">${subject}</div>`;
            const subjectTasks = subjectGroups[subject];
            subjectTasks.forEach(task => {
                const taskDueDate = new Date(task.dueDate);
                taskDueDate.setHours(0,0,0,0);
                
                const startDay = Math.ceil((taskDueDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
                if(startDay > 0 && startDay <= 30){
                   bodyHTML += `
                    <div class="timeline-task-bar" title="${task.title} - Due: ${formatDisplayDateTime(task)}" style="--start-day: ${startDay + 1}; --duration: 1; --task-color: ${subjectColors[subject]}">
                        ${task.title}
                    </div>
                   `;
                }
            });
             for (let i = 0; i < 30; i++) {
                bodyHTML += '<div></div>'; // empty cells for grid alignment
            }
        });

        timelineContainer.innerHTML = `
            <div class="timeline-grid">
                ${headerHTML}
                ${bodyHTML.replace(/<div><\/div>/g, '')}
            </div>
        `;
    };

    const updateSubjectsDatalist = () => {
        const uniqueSubjects = [...new Set(tasks.map(t => t.subject))];
        subjectDatalist.innerHTML = uniqueSubjects.map(s => `<option value="${s}"></option>`).join('');
    };

    // --- TASK MANAGEMENT ---
    const addTask = (title, subject, dueDate, dueTime) => {
        const newTask = {
            id: Date.now().toString(),
            title,
            subject,
            dueDate,
            dueTime,
            completed: false,
        };
        tasks.push(newTask);
        saveTasks();
        render();
    };
    
    const deleteTask = (id) => {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
        render();
    };
    
    const toggleTask = (id) => {
        const task = tasks.find(task => task.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            render();
        }
    };
    
    const openEditModal = (id) => {
        const task = tasks.find(task => task.id === id);
        if (task) {
            editTaskId.value = task.id;
            editTaskTitle.value = task.title;
            editTaskSubject.value = task.subject;
            editTaskDueDate.value = new Date(task.dueDate).toISOString().split('T')[0];
            editTaskDueTime.value = task.dueTime || '';
            editModal.classList.remove('hidden');
        }
    };

    const closeEditModal = () => {
        editModal.classList.add('hidden');
    };

    // --- EVENT LISTENERS ---
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        const subject = taskSubjectInput.value.trim();
        const dueDate = taskDueDateInput.value;
        const dueTime = taskDueTimeInput.value;
        if (title && subject && dueDate && dueTime) {
            addTask(title, subject, dueDate, dueTime);
            taskForm.reset();
            taskTitleInput.focus();
        }
    });

    taskListContainer.addEventListener('click', (e) => {
        const target = e.target;
        const id = target.dataset.id || target.closest('[data-id]')?.dataset.id;
        
        if (!id) return;

        if (target.type === 'checkbox') {
            toggleTask(id);
        } else if (target.closest('.delete-btn')) {
            deleteTask(id);
        } else if (target.closest('.edit-btn')) {
            openEditModal(id);
        }
    });

    editTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = editTaskId.value;
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.title = editTaskTitle.value.trim();
            task.subject = editTaskSubject.value.trim();
            task.dueDate = editTaskDueDate.value;
            task.dueTime = editTaskDueTime.value;
            saveTasks();
            render();
            closeEditModal();
        }
    });

    cancelEditBtn.addEventListener('click', closeEditModal);
    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) {
            closeEditModal();
        }
    });

    // View Switcher Logic
    listViewBtn.addEventListener('click', () => {
        listView.classList.remove('hidden');
        timelineView.classList.add('hidden');
        listViewBtn.classList.add('border-blue-600', 'text-blue-600');
        timelineViewBtn.classList.remove('border-blue-600', 'text-blue-600');
    });
    
    timelineViewBtn.addEventListener('click', () => {
        timelineView.classList.remove('hidden');
        listView.classList.add('hidden');
        timelineViewBtn.classList.add('border-blue-600', 'text-blue-600');
        listViewBtn.classList.remove('border-blue-600', 'text-blue-600');
    });

    render();
});

