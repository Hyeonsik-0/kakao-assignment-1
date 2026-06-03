// ===== 상태 관리 =====

// Todo 항목 전체를 저장하는 배열
let todos = [];

// 각 Todo에 부여할 고유 ID 카운터
let nextId = 1;

// 기본 표시 항목 수 (이 수를 초과하면 토글 버튼 등장)
const INITIAL_VISIBLE = 5;

// 전체 보기 상태 여부 (false: 5개까지만 표시, true: 전체 표시)
let isExpanded = false;

// 현재 선택된 필터 ('all': 전체, 'active': 진행 중, 'completed': 완료)
let currentFilter = 'all';

// 현재 선택된 날짜 (Date 객체, 기본값: 오늘)
let currentDate = new Date();
// 시간 정보를 제거하여 날짜만 비교하도록 함
currentDate.setHours(0, 0, 0, 0);

// 현재 주의 시작 날짜 (월요일, Date 객체)
let weekStartDate = getMonday(new Date());

// 현재 수정 중인 Todo ID (null이면 수정 모드 아님)
let isEditingId = null;

// ===== 로컬스토리지 키 =====
const STORAGE_KEY = 'todoList';

// ===== DOM 요소 참조 =====
const todoInput     = document.getElementById('todoInput');
const addBtn        = document.getElementById('addBtn');
const todoList      = document.getElementById('todoList');
const errorMessage  = document.getElementById('errorMessage');
const emptyMessage  = document.getElementById('emptyMessage');
const toggleViewBtn = document.getElementById('toggleViewBtn');
const filterTabs    = document.querySelectorAll('.filter-tab');
const prevWeekBtn   = document.getElementById('prevWeekBtn');
const nextWeekBtn   = document.getElementById('nextWeekBtn');
const weekRangeDisplay = document.getElementById('weekRangeDisplay');
const weekDaysContainer = document.getElementById('weekDaysContainer');

// ===== 로컬스토리지 관리 함수 =====

/**
 * todos 배열을 로컬스토리지에 저장한다.
 * Date 객체를 ISO 문자열로 변환하여 저장한다.
 */
function saveTodos() {
  const data = {
    todos: todos.map(todo => ({
      ...todo,
      date: todo.date.toISOString() // Date 객체를 문자열로 변환
    })),
    nextId: nextId
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/**
 * 로컬스토리지에서 todos 배열을 불러온다.
 * ISO 문자열을 Date 객체로 복원한다.
 */
function loadTodos() {
  const saved = localStorage.getItem(STORAGE_KEY);
  
  if (saved) {
    try {
      const data = JSON.parse(saved);
      todos = data.todos.map(todo => ({
        ...todo,
        date: new Date(todo.date) // 문자열을 Date 객체로 변환
      }));
      nextId = data.nextId;
    } catch (error) {
      console.error('로컬스토리지 데이터 로드 실패:', error);
      todos = [];
      nextId = 1;
    }
  }
}

// ===== 핵심 기능 함수 =====

/**
 * 새 Todo를 추가한다.
 * 입력값이 비어있으면 에러 메시지를 표시하고 중단한다.
 */
function addTodo() {
  const text = todoInput.value.trim();

  if (!text) {
    showErrorMessage();
    return;
  }

  hideErrorMessage();

  todos.push({ 
    id: nextId++, 
    text, 
    completed: false,
    date: new Date(currentDate) // 현재 선택된 날짜와 함께 저장
  });
  todoInput.value = '';
  saveTodos();
  renderTodos();
}

/**
 * 지정한 ID의 Todo를 삭제한다.
 * @param {number} id - 삭제할 Todo의 ID
 */
function deleteTodo(id) {
  todos = todos.filter(todo => todo.id !== id);
  saveTodos();
  renderTodos();
}

/**
 * 지정한 ID의 Todo 완료 상태를 토글한다.
 * @param {number} id - 상태를 변경할 Todo의 ID
 */
function toggleComplete(id) {
  todos = todos.map(todo =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo
  );
  saveTodos();
  renderTodos();
}

/**
 * 수정 모드로 진입한다.
 * @param {number} id - 수정할 Todo의 ID
 */
function startEdit(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;

  // 수정 모드 시작
  isEditingId = id;
  
  // renderTodos()가 입력란을 생성하고 focus 처리
  renderTodos();
  
  // 렌더링 후 입력란에 포커스
  setTimeout(() => {
    const input = document.querySelector(`[data-id="${id}"] .todo-edit-input`);
    if (input) {
      input.focus();
      input.select();
    }
  }, 0);
}

/**
 * 수정된 내용을 저장한다.
 * 수정 후 텍스트가 비어있으면 저장하지 않는다.
 * @param {number} id - 저장할 Todo의 ID
 */
function saveEdit(id) {
  const item    = document.querySelector(`[data-id="${id}"]`);
  const newText = item.querySelector('.todo-edit-input').value.trim();

  if (!newText) return;

  todos = todos.map(todo =>
    todo.id === id ? { ...todo, text: newText } : todo
  );
  
  // 수정 모드 종료
  isEditingId = null;
  
  saveTodos();
  renderTodos();
}

/**
 * 전체 보기 / 간략히 보기 상태를 토글한다.
 */
function toggleView() {
  isExpanded = !isExpanded;
  renderTodos();
}

/**
 * 필터를 변경하고 다시 렌더링한다.
 * @param {string} filter - 필터 타입 ('all', 'active', 'completed')
 */
function setFilter(filter) {
  currentFilter = filter;
  isExpanded = false; // 필터 변경 시 접힘 상태로 초기화
  renderTodos();
  updateFilterTabs();
}

/**
 * 현재 필터에 따라 표시할 Todo를 필터링한다.
 * @returns {array} 필터링된 Todo 배열
 */
function getFilteredTodos() {
  if (currentFilter === 'active') {
    return todos.filter(todo => !todo.completed);
  } else if (currentFilter === 'completed') {
    return todos.filter(todo => todo.completed);
  }
  return todos; // 'all'
}

/**
 * 필터 탭의 활성 상태를 업데이트한다.
 */
function updateFilterTabs() {
  filterTabs.forEach(tab => {
    if (tab.dataset.filter === currentFilter) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });
}

/**
 * 두 Date 객체가 같은 날짜인지 비교한다.
 * @param {Date} date1 - 첫 번째 날짜
 * @param {Date} date2 - 두 번째 날짜
 * @returns {boolean} 같은 날짜이면 true
 */
function isSameDate(date1, date2) {
  return date1.getFullYear() === date2.getFullYear() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getDate() === date2.getDate();
}

/**
 * 주어진 날짜가 속한 주의 월요일을 반환한다.
 * @param {Date} date - 기준 날짜
 * @returns {Date} 해당 주의 월요일
 */
function getMonday(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // 월요일 계산
  d.setDate(diff);
  return d;
}

/**
 * 현재 주의 월요일부터 일요일까지 7개 날짜 배열을 반환한다.
 * @returns {array} [월, 화, 수, 목, 금, 토, 일] 날짜 배열
 */
function getWeekDates() {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStartDate);
    date.setDate(date.getDate() + i);
    dates.push(date);
  }
  return dates;
}

/**
 * 특정 날짜의 Todo 개수를 반환한다.
 * @param {Date} date - 대상 날짜
 * @returns {number} Todo 개수
 */
function getTodoCountForDate(date) {
  return todos.filter(todo => isSameDate(todo.date, date)).length;
}

/**
 * 특정 날짜가 오늘인지 확인한다.
 * @param {Date} date - 확인할 날짜
 * @returns {boolean} 오늘이면 true
 */
function isToday(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return isSameDate(date, today);
}

/**
 * 주차를 이동하고 화면을 업데이트한다.
 * @param {number} direction - 이동 방향 (-1: 이전주, 1: 다음주)
 */
function changeWeek(direction) {
  weekStartDate.setDate(weekStartDate.getDate() + (direction * 7));
  updateWeekRange();
  renderWeekView();
  renderTodos();
}

/**
 * 주간 범위를 표시한다.
 */
function updateWeekRange() {
  const endDate = new Date(weekStartDate);
  endDate.setDate(endDate.getDate() + 6);

  const month1 = weekStartDate.getMonth() + 1;
  const date1 = weekStartDate.getDate();
  const month2 = endDate.getMonth() + 1;
  const date2 = endDate.getDate();

  weekRangeDisplay.textContent = `${month1}월 ${date1}일 - ${month2}월 ${date2}일`;
}

/**
 * 날짜를 선택하고 화면을 업데이트한다.
 * @param {Date} date - 선택할 날짜
 */
function selectDate(date) {
  currentDate = new Date(date);
  renderWeekView();
  renderTodos();
}

/**
 * 주간 뷰를 렌더링한다.
 */
function renderWeekView() {
  weekDaysContainer.innerHTML = '';
  const weekDates = getWeekDates();
  const dayNames = ['월', '화', '수', '목', '금', '토', '일'];

  weekDates.forEach((date, index) => {
    const dayBtn = document.createElement('button');
    dayBtn.className = 'week-day-btn';
    
    // 선택된 날짜 표시
    if (isSameDate(date, currentDate)) {
      dayBtn.classList.add('selected');
    }
    
    // 오늘 표시
    if (isToday(date)) {
      dayBtn.classList.add('today');
    }

    const todoCount = getTodoCountForDate(date);
    dayBtn.innerHTML = `
      <div class="week-day-label">${dayNames[index]}</div>
      <div class="week-day-date">${date.getDate()}</div>
      <div class="week-todo-count">${todoCount}</div>
    `;

    dayBtn.addEventListener('click', () => selectDate(date));
    weekDaysContainer.appendChild(dayBtn);
  });
}

/**
 * 날짜를 한국식 문자열로 포맷한다.
 * @param {Date} date - 포맷할 날짜
 * @returns {string} 포맷된 날짜 문자열 (예: "2026년 6월 3일 수요일")
 */
function formatDateDisplay(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const dayNames = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const dayName = dayNames[date.getDay()];

  if (isSameDate(date, today)) {
    return `오늘 (${year}년 ${month}월 ${day}일 ${dayName})`;
  }

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (isSameDate(date, tomorrow)) {
    return `내일 (${year}년 ${month}월 ${day}일 ${dayName})`;
  }

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isSameDate(date, yesterday)) {
    return `어제 (${year}년 ${month}월 ${day}일 ${dayName})`;
  }

  return `${year}년 ${month}월 ${day}일 ${dayName}`;
}

/**
 * 날짜를 이동하고 화면을 업데이트한다.
 * @param {number} days - 이동할 날짜 수 (음수: 이전, 양수: 다음)
 */
function changeDate(days) {
  currentDate.setDate(currentDate.getDate() + days);
  updateDateDisplay();
  renderTodos();
}

/**
 * 날짜 표시를 업데이트한다.
 */
function updateDateDisplay() {
  currentDateDisplay.textContent = formatDateDisplay(currentDate);
}

/**
 * 현재 필터와 날짜에 따라 표시할 Todo를 필터링한다.
 * @returns {array} 필터링된 Todo 배열
 */
function getFilteredTodosWithDate() {
  // 먼저 현재 날짜의 Todo만 필터링
  let filtered = todos.filter(todo => isSameDate(todo.date, currentDate));

  // 그 다음 상태 필터 적용
  if (currentFilter === 'active') {
    filtered = filtered.filter(todo => !todo.completed);
  } else if (currentFilter === 'completed') {
    filtered = filtered.filter(todo => todo.completed);
  }

  return filtered;
}

// ===== 렌더링 =====

/**
 * todos 배열을 기반으로 목록을 DOM에 다시 그린다.
 * 현재 필터에 따라 필터링되고, isExpanded 상태에 따라 전체 또는 INITIAL_VISIBLE개까지만 렌더링한다.
 */
function renderTodos() {
  todoList.innerHTML = '';

  const filteredTodos = getFilteredTodosWithDate();

  // 필터링된 목록이 비었을 때 안내 메시지 표시 여부 결정
  emptyMessage.classList.toggle('hidden', filteredTodos.length > 0);

  // 펼침 상태면 전체, 접힘 상태면 INITIAL_VISIBLE개까지만 렌더링
  const visibleTodos = isExpanded ? filteredTodos : filteredTodos.slice(0, INITIAL_VISIBLE);

  visibleTodos.forEach(todo => {
    const li = document.createElement('li');
    li.className  = `todo-item${todo.completed ? ' completed' : ''}`;
    li.dataset.id = todo.id;

    let textEl;
    
    // 수정 모드 중인 todo는 입력란 표시
    if (isEditingId === todo.id) {
      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'todo-edit-input';
      input.value = todo.text;
      input.maxLength = 100;
      input.focus();
      
      // Enter 키로 저장
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveEdit(todo.id);
      });
      
      textEl = input;
    } else {
      const textSpan = document.createElement('span');
      textSpan.className = 'todo-text';
      textSpan.textContent = todo.text;
      textEl = textSpan;
    }

    const actions = document.createElement('div');
    actions.className = 'btn-actions';

    const completeBtn       = document.createElement('button');
    completeBtn.className   = 'btn btn-complete';
    completeBtn.textContent = todo.completed ? '취소' : '완료';
    completeBtn.onclick     = () => toggleComplete(todo.id);
    // 수정 모드 중이면 완료 버튼 비활성화
    completeBtn.disabled    = (isEditingId !== null);

    const editBtn       = document.createElement('button');
    editBtn.className   = 'btn btn-edit';
    editBtn.textContent = isEditingId === todo.id ? '저장' : '수정';
    editBtn.disabled    = false; // 완료 상태에서도 수정 가능
    editBtn.onclick     = () => {
      if (isEditingId === todo.id) {
        saveEdit(todo.id);
      } else {
        startEdit(todo.id);
      }
    };

    const deleteBtn       = document.createElement('button');
    deleteBtn.className   = 'btn btn-delete';
    deleteBtn.textContent = '삭제';
    deleteBtn.onclick     = () => deleteTodo(todo.id);

    actions.append(completeBtn, editBtn, deleteBtn);
    li.append(textEl, actions);
    todoList.appendChild(li);
  });

  // 항목이 INITIAL_VISIBLE을 초과할 때만 토글 버튼 표시
  if (filteredTodos.length > INITIAL_VISIBLE) {
    toggleViewBtn.textContent = isExpanded ? '간략히 보기' : '전체 보기';
    toggleViewBtn.classList.remove('hidden');
  } else {
    // 5개 이하로 줄면 자동으로 접힘 상태로 초기화
    isExpanded = false;
    toggleViewBtn.classList.add('hidden');
  }
}

// ===== 메시지 유틸 =====

function showErrorMessage() {
  errorMessage.classList.remove('hidden');
}

function hideErrorMessage() {
  errorMessage.classList.add('hidden');
}

// ===== 이벤트 리스너 =====

addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') addTodo(); });
todoInput.addEventListener('input',   () => { if (todoInput.value.trim()) hideErrorMessage(); });
toggleViewBtn.addEventListener('click', toggleView);

// 필터 탭 클릭 이벤트
filterTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    setFilter(tab.dataset.filter);
  });
});

// 날짜 네비게이션 이벤트
prevWeekBtn.addEventListener('click', () => changeWeek(-1));
nextWeekBtn.addEventListener('click', () => changeWeek(1));

// ===== 초기화 =====
loadTodos();
updateWeekRange();
renderWeekView();
renderTodos();
