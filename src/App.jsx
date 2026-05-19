import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "notebook.todo.tasks";
const filters = ["전체", "진행 중", "완료"];
const weekDays = ["일", "월", "화", "수", "목", "금", "토"];

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function readStoredTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    const parsedTasks = savedTasks ? JSON.parse(savedTasks) : [];
    const todayKey = toDateKey(new Date());

    return parsedTasks.map((task) => ({
      ...task,
      dateKey: task.dateKey ?? toDateKey(new Date(task.createdAt ?? todayKey)),
    }));
  } catch {
    return [];
  }
}

function formatDateTime(date) {
  return {
    date: new Intl.DateTimeFormat("ko-KR", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(date),
    time: new Intl.DateTimeFormat("ko-KR", {
      hour: "numeric",
      minute: "2-digit",
    }).format(date),
  };
}

function formatSelectedDate(dateKey) {
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(fromDateKey(dateKey));
}

function buildCalendarDays(viewDate) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const startDate = new Date(year, month, 1 - firstDay.getDay());

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(startDate);
    date.setDate(startDate.getDate() + index);

    return {
      date,
      dateKey: toDateKey(date),
      isCurrentMonth: date.getMonth() === month,
    };
  });
}

function buildCalendarWeeks(viewDate) {
  const days = buildCalendarDays(viewDate);
  return Array.from({ length: 6 }, (_, index) => days.slice(index * 7, index * 7 + 7));
}

export default function App() {
  const [tasks, setTasks] = useState(readStoredTasks);
  const [newTask, setNewTask] = useState("");
  const [filter, setFilter] = useState("전체");
  const [now, setNow] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [viewDate, setViewDate] = useState(() => new Date());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedTasks = useMemo(
    () => tasks.filter((task) => task.dateKey === selectedDateKey),
    [selectedDateKey, tasks],
  );

  const visibleTasks = useMemo(() => {
    if (filter === "진행 중") return selectedTasks.filter((task) => !task.completed);
    if (filter === "완료") return selectedTasks.filter((task) => task.completed);
    return selectedTasks;
  }, [filter, selectedTasks]);

  const calendarWeeks = useMemo(() => buildCalendarWeeks(viewDate), [viewDate]);
  const todayKey = toDateKey(now);
  const completedCount = selectedTasks.filter((task) => task.completed).length;
  const activeCount = selectedTasks.length - completedCount;
  const displayDate = formatDateTime(now);
  const selectedDateLabel = formatSelectedDate(selectedDateKey);
  const monthLabel = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
  }).format(viewDate);

  const taskCountByDate = useMemo(() => {
    return tasks.reduce((counts, task) => {
      counts[task.dateKey] = (counts[task.dateKey] ?? 0) + (task.completed ? 0 : 1);
      return counts;
    }, {});
  }, [tasks]);

  const tasksByDate = useMemo(() => {
    return tasks.reduce((groupedTasks, task) => {
      if (!groupedTasks[task.dateKey]) groupedTasks[task.dateKey] = [];
      groupedTasks[task.dateKey].push(task);
      return groupedTasks;
    }, {});
  }, [tasks]);

  const selectedWeekIndex = useMemo(() => {
    const weekIndex = calendarWeeks.findIndex((week) =>
      week.some((day) => day.dateKey === selectedDateKey),
    );
    return weekIndex === -1 ? 0 : weekIndex;
  }, [calendarWeeks, selectedDateKey]);

  const selectedWeekTasks = useMemo(() => {
    const selectedWeek = calendarWeeks[selectedWeekIndex] ?? [];
    const selectedWeekDateKeys = new Set(selectedWeek.map((day) => day.dateKey));
    return tasks.filter((task) => selectedWeekDateKeys.has(task.dateKey));
  }, [calendarWeeks, selectedWeekIndex, tasks]);

  function selectDate(date) {
    setSelectedDateKey(toDateKey(date));
    setViewDate(new Date(date.getFullYear(), date.getMonth(), 1));
  }

  function selectWeek(weekIndex) {
    const week = calendarWeeks[weekIndex] ?? [];
    const dateToSelect =
      week.find((day) => day.isCurrentMonth)?.date ?? week[0]?.date ?? new Date();
    selectDate(dateToSelect);
  }

  function moveMonth(direction) {
    setViewDate((currentDate) => {
      const nextDate = new Date(currentDate);
      nextDate.setMonth(currentDate.getMonth() + direction);
      return nextDate;
    });
  }

  function addTask() {
    const label = newTask.trim();
    if (!label) return;

    setTasks((currentTasks) => [
      {
        id: crypto.randomUUID(),
        label,
        completed: false,
        createdAt: new Date().toISOString(),
        dateKey: selectedDateKey,
      },
      ...currentTasks,
    ]);
    setNewTask("");
  }

  function toggleTask(id) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function deleteTask(id) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));
  }

  function handleKeyDown(event) {
    if (event.key === "Enter") addTask();
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f2ec] px-3 py-5 text-stone-900 sm:px-5 lg:px-6">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(129,173,151,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(219,166,139,0.18),transparent_30%)]" />

      <section className="relative mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-7xl items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="w-full rounded-[2rem] border border-white/80 bg-[#fffdf8]/90 p-3 shadow-notebook backdrop-blur sm:p-5"
        >
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(22rem,0.8fr)]">
            <section className="rounded-[1.5rem] border border-stone-200/80 bg-[linear-gradient(180deg,#fffefa_0%,#fbf7ef_100%)] p-3 shadow-inner sm:p-5">
              <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="min-w-0 text-3xl font-semibold text-stone-950 sm:text-4xl">
                    {monthLabel}
                  </h2>
                  <button
                    onClick={() => moveMonth(-1)}
                    aria-label="이전 달"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    onClick={() => moveMonth(1)}
                    aria-label="다음 달"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectDate(new Date())}
                    aria-label="오늘로 이동"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-white/75 text-stone-600 transition hover:bg-white hover:text-stone-950"
                  >
                    <RotateCcw size={20} />
                  </button>
                  <div className="rounded-2xl border border-stone-200 bg-white/70 px-4 py-2 text-sm text-stone-600 shadow-sm">
                    선택 주 {selectedWeekIndex + 1}주 · 할 일 {selectedWeekTasks.length}개
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] border-b border-r border-stone-300/80 bg-white/55">
                <div className="border-l border-t border-stone-300/80 bg-stone-100/70" />
                {weekDays.map((weekDay, index) => (
                  <div
                    key={weekDay}
                    className={`border-l border-t border-stone-300/80 px-2 py-3 text-center text-sm font-semibold ${
                      index === 0
                        ? "text-rose-500"
                        : index === 6
                          ? "text-sky-600"
                          : "text-stone-600"
                    }`}
                  >
                    {weekDay}
                  </div>
                ))}

                {calendarWeeks.map((week, weekIndex) => {
                  const isExpandedWeek = weekIndex === selectedWeekIndex;
                  const weekActiveTasks = week.reduce(
                    (count, day) => count + (taskCountByDate[day.dateKey] ?? 0),
                    0,
                  );

                  return (
                    <Fragment key={`calendar-week-${weekIndex}`}>
                      <button
                        key={`week-${weekIndex}`}
                        onClick={() => selectWeek(weekIndex)}
                        style={{ minHeight: isExpandedWeek ? "16rem" : "7.75rem" }}
                        className={`border-l border-t border-stone-300/80 px-2 text-xs font-semibold transition-all duration-300 ${
                          isExpandedWeek
                            ? "bg-stone-900 text-white"
                            : "bg-stone-100/70 text-stone-500 hover:bg-emerald-50 hover:text-emerald-800"
                        }`}
                      >
                        <span className="block">{weekIndex + 1}주</span>
                        <span className="mt-1 block text-[11px] opacity-75">{weekActiveTasks}개</span>
                      </button>
                      {week.map((day) => {
                        const isSelected = day.dateKey === selectedDateKey;
                        const isToday = day.dateKey === todayKey;
                        const dayTasks = tasksByDate[day.dateKey] ?? [];
                        const visibleDayTasks = dayTasks.slice(0, isExpandedWeek ? 5 : 3);
                        const hiddenTaskCount = dayTasks.length - visibleDayTasks.length;

                        return (
                          <button
                            key={day.dateKey}
                            onClick={() => selectDate(day.date)}
                            style={{ minHeight: isExpandedWeek ? "16rem" : "7.75rem" }}
                            className={`group relative flex flex-col border-l border-t border-stone-300/80 p-2 text-left transition-all duration-300 sm:p-3 ${
                              isSelected
                                ? "bg-stone-900 text-white shadow-inner"
                                : day.isCurrentMonth
                                  ? "bg-white/70 text-stone-800 hover:bg-emerald-50"
                                  : "bg-stone-50/60 text-stone-400 hover:bg-white/80"
                            }`}
                          >
                            <div className="mb-2 flex items-start justify-between gap-2">
                              <span
                                className={`flex h-8 min-w-8 items-center justify-center rounded-full text-lg font-semibold ${
                                  isToday
                                    ? isSelected
                                      ? "bg-white text-stone-950"
                                      : "bg-emerald-600 text-white"
                                    : ""
                                }`}
                              >
                                {day.date.getDate()}
                              </span>
                              {dayTasks.length > 0 && (
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    isSelected
                                      ? "bg-white/15 text-white"
                                      : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {dayTasks.length}
                                </span>
                              )}
                            </div>

                            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-hidden">
                              {visibleDayTasks.map((task) => (
                                <span
                                  key={task.id}
                                  className={`truncate rounded-lg px-2 py-1 text-xs font-medium sm:text-sm ${
                                    task.completed
                                      ? isSelected
                                        ? "bg-white/10 text-white/60 line-through"
                                        : "bg-stone-100 text-stone-400 line-through"
                                      : isSelected
                                        ? "bg-white/15 text-white"
                                        : "bg-sky-100 text-sky-800"
                                  }`}
                                >
                                  {task.label}
                                </span>
                              ))}
                              {hiddenTaskCount > 0 && (
                                <span
                                  className={`px-2 pt-1 text-xs ${
                                    isSelected ? "text-white/65" : "text-stone-500"
                                  }`}
                                >
                                  +{hiddenTaskCount}개 더
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </div>
            </section>

            <div className="rounded-[1.5rem] border border-stone-200/80 bg-[linear-gradient(180deg,#fffefa_0%,#fbf7ef_100%)] p-5 shadow-inner sm:p-7">
              <header className="mb-7 flex flex-col gap-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
                <div>
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm sm:mx-0">
                    <ClipboardList size={22} />
                  </div>
                  <h1 className="text-3xl font-semibold tracking-normal text-stone-950 sm:text-4xl">
                    To do list
                  </h1>
                  <p className="mt-2 text-sm text-stone-500">
                    {selectedDateLabel} · 진행 중 {activeCount}개 · 완료 {completedCount}개
                  </p>
                </div>

                <div className="mx-auto flex w-fit flex-col gap-2 rounded-2xl border border-stone-200 bg-white/70 px-4 py-3 text-sm text-stone-600 shadow-sm sm:mx-0">
                  <span className="flex items-center justify-center gap-2 sm:justify-start">
                    <CalendarDays size={16} className="text-rose-500" />
                    {displayDate.date}
                  </span>
                  <span className="flex items-center justify-center gap-2 font-medium text-stone-800 sm:justify-start">
                    <Clock3 size={16} className="text-emerald-700" />
                    {displayDate.time}
                  </span>
                </div>
              </header>

              <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-stone-200 bg-white/75 p-2 shadow-sm sm:flex-row">
                <input
                  value={newTask}
                  onChange={(event) => setNewTask(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`${selectedDateLabel} 할 일을 적어보세요`}
                  className="min-h-12 flex-1 rounded-2xl bg-transparent px-4 text-base text-stone-900 outline-none placeholder:text-stone-400"
                />
                <button
                  onClick={addTask}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-stone-900 px-5 font-medium text-white shadow-md shadow-stone-900/15 transition duration-200 hover:-translate-y-0.5 hover:bg-stone-800 hover:shadow-lg active:translate-y-0"
                >
                  <Plus size={18} />
                  추가
                </button>
              </div>

              <div className="min-h-[23rem]">
                <AnimatePresence mode="popLayout">
                  {visibleTasks.length > 0 ? (
                    <motion.ul layout className="space-y-3">
                      {visibleTasks.map((task) => (
                        <motion.li
                          layout
                          key={task.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 20, scale: 0.98 }}
                          transition={{ duration: 0.22 }}
                          className="group flex items-center gap-3 rounded-3xl border border-stone-200/80 bg-white/80 p-3 shadow-task transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:bg-white"
                        >
                          <button
                            onClick={() => toggleTask(task.id)}
                            aria-label={task.completed ? "진행 중으로 표시" : "완료로 표시"}
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition duration-200 ${
                              task.completed
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-stone-300 bg-stone-50 text-transparent hover:border-emerald-500"
                            }`}
                          >
                            <Check size={16} strokeWidth={3} />
                          </button>

                          <span
                            className={`min-w-0 flex-1 break-words text-left text-base transition duration-200 ${
                              task.completed
                                ? "text-stone-400 line-through decoration-stone-400"
                                : "text-stone-800"
                            }`}
                          >
                            {task.label}
                          </span>

                          <button
                            onClick={() => deleteTask(task.id)}
                            aria-label="할 일 삭제"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-400 opacity-70 transition duration-200 hover:bg-rose-50 hover:text-rose-500 hover:opacity-100"
                          >
                            <Trash2 size={18} />
                          </button>
                        </motion.li>
                      ))}
                    </motion.ul>
                  ) : (
                    <motion.div
                      key="empty-state"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex min-h-[23rem] flex-col items-center justify-center rounded-3xl border border-dashed border-stone-300 bg-white/40 px-6 text-center"
                    >
                      <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-[#f0e6d6] text-stone-700 shadow-sm">
                        <Sparkles size={32} />
                      </div>
                      <h2 className="text-xl font-semibold text-stone-900">
                        선택한 날짜에 할 일이 없어요
                      </h2>
                      <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                        달력에서 날짜를 고르고 그날 할 일을 추가해보세요.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <nav className="mt-6 grid grid-cols-3 gap-2 rounded-3xl border border-stone-200 bg-white/70 p-2 shadow-sm">
                {filters.map((filterName) => (
                  <button
                    key={filterName}
                    onClick={() => setFilter(filterName)}
                    className={`relative rounded-2xl px-3 py-3 text-sm font-medium transition duration-200 ${
                      filter === filterName
                        ? "text-stone-950"
                        : "text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                    }`}
                  >
                    {filter === filterName && (
                      <motion.span
                        layoutId="active-filter"
                        className="absolute inset-0 rounded-2xl bg-[#e9dfcf] shadow-sm"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="relative">{filterName}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}
