import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Edit3,
  Flag,
  ListChecks,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";

const TASK_STORAGE_KEY = "notebook.todo.tasks";
const GOAL_STORAGE_KEY = "notebook.todo.monthlyGoals";
const WALLPAPER_STORAGE_KEY = "notebook.todo.wallpaperMode";
const filters = ["전체", "진행 중", "완료"];
const weekDays = ["일", "월", "화", "수", "목", "금", "토"];

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toMonthKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function fromDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function readJson(key, fallback) {
  try {
    const savedValue = localStorage.getItem(key);
    return savedValue ? JSON.parse(savedValue) : fallback;
  } catch {
    return fallback;
  }
}

function readStoredTasks() {
  const savedTasks = readJson(TASK_STORAGE_KEY, []);
  const todayKey = toDateKey(new Date());

  return savedTasks.map((task) => ({
    ...task,
    dateKey: task.dateKey ?? toDateKey(new Date(task.createdAt ?? todayKey)),
  }));
}

function readStoredGoals() {
  return readJson(GOAL_STORAGE_KEY, {});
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

function ProgressRing({ value }) {
  const clampedValue = Math.max(0, Math.min(100, value));

  return (
    <div className="relative flex h-16 w-16 items-center justify-center">
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(#047857 ${clampedValue * 3.6}deg, #e7e0d4 0deg)`,
        }}
      />
      <div className="absolute inset-1.5 rounded-full bg-[#fffdf8]" />
      <span className="relative text-sm font-semibold text-stone-900">{clampedValue}%</span>
    </div>
  );
}

function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(" ");
  const lines = [];
  let currentLine = "";

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (context.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
      return;
    }

    if (currentLine) lines.push(currentLine);
    currentLine = word;
  });

  if (currentLine) lines.push(currentLine);

  lines.slice(0, maxLines).forEach((line, index) => {
    const suffix = index === maxLines - 1 && lines.length > maxLines ? "..." : "";
    context.fillText(`${line}${suffix}`, x, y + index * lineHeight);
  });

  return Math.min(lines.length, maxLines) * lineHeight;
}

function createWallpaperDataUrl({ monthLabel, selectedDateLabel, goals, tasks }) {
  const canvas = document.createElement("canvas");
  canvas.width = 1920;
  canvas.height = 1080;
  const context = canvas.getContext("2d");
  const fontFamily = "'Malgun Gothic', 'Segoe UI', sans-serif";

  const background = context.createLinearGradient(0, 0, 1920, 1080);
  background.addColorStop(0, "#fbf7ed");
  background.addColorStop(0.48, "#e8f2ec");
  background.addColorStop(1, "#f4ddd0");
  context.fillStyle = background;
  context.fillRect(0, 0, 1920, 1080);

  context.fillStyle = "rgba(255,255,255,0.48)";
  context.beginPath();
  context.arc(360, 160, 270, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.arc(1630, 920, 320, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#1c1917";
  context.font = `700 74px ${fontFamily}`;
  context.fillText(monthLabel, 120, 130);
  context.font = `500 30px ${fontFamily}`;
  context.fillStyle = "#78716c";
  context.fillText("Notebook Todo monthly wallpaper", 124, 178);

  const cardTop = 250;
  const cardHeight = 700;
  const cardWidth = 780;
  const gap = 80;
  const leftX = 120;
  const rightX = leftX + cardWidth + gap;

  [
    [leftX, "월간 목표", `${goals.filter((goal) => goal.completed).length}/${goals.length} 완료`],
    [rightX, "선택한 날짜 할 일", selectedDateLabel],
  ].forEach(([x, title, subtitle]) => {
    context.fillStyle = "rgba(255,255,255,0.68)";
    context.beginPath();
    context.roundRect(x, cardTop, cardWidth, cardHeight, 34);
    context.fill();
    context.strokeStyle = "rgba(255,255,255,0.95)";
    context.lineWidth = 2;
    context.stroke();

    context.fillStyle = "#1c1917";
    context.font = `700 46px ${fontFamily}`;
    context.fillText(title, x + 52, cardTop + 82);
    context.fillStyle = "#78716c";
    context.font = `500 26px ${fontFamily}`;
    context.fillText(subtitle, x + 52, cardTop + 126);
  });

  function drawItems(items, x, y, emptyText, accentColor) {
    if (items.length === 0) {
      context.fillStyle = "#78716c";
      context.font = `500 32px ${fontFamily}`;
      context.fillText(emptyText, x + 52, y + 86);
      return;
    }

    let cursorY = y;
    items.slice(0, 9).forEach((item) => {
      context.fillStyle = item.completed ? accentColor : "rgba(255,255,255,0.78)";
      context.beginPath();
      context.roundRect(x + 52, cursorY, cardWidth - 104, 68, 18);
      context.fill();

      context.fillStyle = item.completed ? "#ffffff" : "#44403c";
      context.font = `700 30px ${fontFamily}`;
      context.fillText(item.completed ? "✓" : "○", x + 78, cursorY + 44);
      context.font = `500 28px ${fontFamily}`;
      const usedHeight = drawWrappedText(context, item.label, x + 130, cursorY + 43, 540, 34, 1);
      cursorY += Math.max(78, usedHeight + 44);
    });

    if (items.length > 9) {
      context.fillStyle = "#78716c";
      context.font = `500 24px ${fontFamily}`;
      context.fillText(`+${items.length - 9}개 더`, x + 68, cursorY + 28);
    }
  }

  drawItems(goals, leftX, cardTop + 170, "이 달의 목표가 없어요.", "#047857");
  drawItems(tasks, rightX, cardTop + 170, "선택한 날짜에 할 일이 없어요.", "#1c1917");

  context.fillStyle = "#57534e";
  context.font = `500 26px ${fontFamily}`;
  context.fillText("앱에서 목표를 수정한 뒤 다시 제출하면 배경화면도 새로 바뀝니다.", 120, 1010);

  return canvas.toDataURL("image/png");
}

export default function App() {
  const [tasks, setTasks] = useState(readStoredTasks);
  const [monthlyGoals, setMonthlyGoals] = useState(readStoredGoals);
  const [newTask, setNewTask] = useState("");
  const [newGoal, setNewGoal] = useState("");
  const [filter, setFilter] = useState("전체");
  const [wallpaperStatus, setWallpaperStatus] = useState("");
  const [now, setNow] = useState(new Date());
  const [selectedDateKey, setSelectedDateKey] = useState(() => toDateKey(new Date()));
  const [viewDate, setViewDate] = useState(() => new Date());
  const [isWallpaperMode, setIsWallpaperMode] = useState(false);

  useEffect(() => {
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(GOAL_STORAGE_KEY, JSON.stringify(monthlyGoals));
  }, [monthlyGoals]);

  useEffect(() => {
    localStorage.setItem(WALLPAPER_STORAGE_KEY, String(isWallpaperMode));
  }, [isWallpaperMode]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const calendarWeeks = useMemo(() => buildCalendarWeeks(viewDate), [viewDate]);
  const todayKey = toDateKey(now);
  const selectedMonthKey = toMonthKey(viewDate);
  const selectedTasks = useMemo(
    () => tasks.filter((task) => task.dateKey === selectedDateKey),
    [selectedDateKey, tasks],
  );
  const selectedGoals = monthlyGoals[selectedMonthKey] ?? [];

  const visibleTasks = useMemo(() => {
    if (filter === "진행 중") return selectedTasks.filter((task) => !task.completed);
    if (filter === "완료") return selectedTasks.filter((task) => task.completed);
    return selectedTasks;
  }, [filter, selectedTasks]);

  const completedCount = selectedTasks.filter((task) => task.completed).length;
  const activeCount = selectedTasks.length - completedCount;
  const completedGoalCount = selectedGoals.filter((goal) => goal.completed).length;
  const goalProgress =
    selectedGoals.length === 0 ? 0 : Math.round((completedGoalCount / selectedGoals.length) * 100);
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

  function addGoal() {
    const label = newGoal.trim();
    if (!label) return;

    setMonthlyGoals((currentGoals) => ({
      ...currentGoals,
      [selectedMonthKey]: [
        {
          id: crypto.randomUUID(),
          label,
          completed: false,
          createdAt: new Date().toISOString(),
        },
        ...(currentGoals[selectedMonthKey] ?? []),
      ],
    }));
    setNewGoal("");
  }

  function toggleTask(id) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  }

  function toggleGoal(id) {
    setMonthlyGoals((currentGoals) => ({
      ...currentGoals,
      [selectedMonthKey]: (currentGoals[selectedMonthKey] ?? []).map((goal) =>
        goal.id === id ? { ...goal, completed: !goal.completed } : goal,
      ),
    }));
  }

  function deleteTask(id) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== id));
  }

  function deleteGoal(id) {
    setMonthlyGoals((currentGoals) => ({
      ...currentGoals,
      [selectedMonthKey]: (currentGoals[selectedMonthKey] ?? []).filter((goal) => goal.id !== id),
    }));
  }

  function handleTaskKeyDown(event) {
    if (event.key === "Enter") addTask();
  }

  function handleGoalKeyDown(event) {
    if (event.key === "Enter") addGoal();
  }

  async function submitWallpaper() {
    setWallpaperStatus("배경화면을 만드는 중...");

    if (!window.notebookWallpaper?.setWallpaper) {
      setWallpaperStatus("브라우저에서는 실제 배경화면을 바꿀 수 없어요. Electron 앱에서 실행해주세요.");
      return;
    }

    try {
      const dataUrl = createWallpaperDataUrl({
        monthLabel,
        selectedDateLabel,
        goals: selectedGoals,
        tasks: selectedTasks,
      });
      await window.notebookWallpaper.setWallpaper(dataUrl);
      setWallpaperStatus("노트북 배경화면으로 설정했어요.");
    } catch (error) {
      setWallpaperStatus(error?.message ?? "배경화면 설정에 실패했어요.");
    }
  }

  if (isWallpaperMode) {
    return (
      <main className="min-h-screen overflow-hidden bg-[#f4efe5] px-4 py-5 text-stone-950 sm:px-7">
        <div className="fixed inset-0 bg-[linear-gradient(135deg,#fbf7ed_0%,#e8f2ec_46%,#f4ddd0_100%)]" />
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(255,255,255,0.92),transparent_26%),radial-gradient(circle_at_82%_88%,rgba(255,255,255,0.6),transparent_28%)]" />

        <section className="relative mx-auto grid min-h-[calc(100vh-2.5rem)] w-full max-w-6xl grid-rows-[auto_1fr_auto] gap-8">
          <header className="flex items-start justify-between gap-4">
            <div>
              <p className="text-base font-medium text-stone-500">{displayDate.date}</p>
              <h1 className="mt-1 text-5xl font-semibold tracking-normal text-stone-950 sm:text-7xl">
                {displayDate.time}
              </h1>
            </div>
            <button
              onClick={() => setIsWallpaperMode(false)}
              aria-label="편집 모드"
              title="편집 모드"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/70 text-stone-700 shadow-sm backdrop-blur transition hover:bg-white hover:text-stone-950"
            >
              <Edit3 size={20} />
            </button>
          </header>

          <div className="grid content-center gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
            <section className="rounded-[1.5rem] border border-white/80 bg-white/55 p-5 shadow-notebook backdrop-blur sm:p-7">
              <div className="mb-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-emerald-700">{monthLabel}</p>
                  <h2 className="mt-1 text-3xl font-semibold text-stone-950">월간 목표</h2>
                </div>
                <ProgressRing value={goalProgress} />
              </div>

              <ul className="space-y-3">
                {selectedGoals.length > 0 ? (
                  selectedGoals.map((goal) => (
                    <li
                      key={goal.id}
                      className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-lg ${
                        goal.completed
                          ? "bg-emerald-700 text-white"
                          : "bg-white/75 text-stone-800"
                      }`}
                    >
                      <Check className="mt-1 shrink-0" size={20} />
                      <span className={goal.completed ? "line-through decoration-white/70" : ""}>
                        {goal.label}
                      </span>
                    </li>
                  ))
                ) : (
                  <li className="rounded-2xl border border-dashed border-stone-300 bg-white/45 px-4 py-8 text-center text-stone-500">
                    이 달의 목표를 적어두면 여기에 크게 보여요.
                  </li>
                )}
              </ul>
            </section>

            <section className="rounded-[1.5rem] border border-white/80 bg-white/55 p-5 shadow-notebook backdrop-blur sm:p-7">
              <div className="mb-6">
                <p className="text-sm font-semibold text-rose-600">{selectedDateLabel}</p>
                <h2 className="mt-1 text-3xl font-semibold text-stone-950">오늘 할 일</h2>
              </div>

              <ul className="space-y-3">
                {selectedTasks.length > 0 ? (
                  selectedTasks.map((task) => (
                    <li
                      key={task.id}
                      className={`flex items-start gap-3 rounded-2xl px-4 py-3 text-lg ${
                        task.completed ? "bg-stone-900 text-white" : "bg-white/75 text-stone-800"
                      }`}
                    >
                      <Check className="mt-1 shrink-0" size={20} />
                      <span className={task.completed ? "line-through decoration-white/70" : ""}>
                        {task.label}
                      </span>
                    </li>
                  ))
                ) : (
                  <li className="rounded-2xl border border-dashed border-stone-300 bg-white/45 px-4 py-8 text-center text-stone-500">
                    선택한 날짜에 할 일이 없어요.
                  </li>
                )}
              </ul>
            </section>
          </div>

          <footer className="flex items-center justify-between gap-4 text-sm text-stone-500">
            <span>Notebook Todo</span>
            <span>
              목표 {completedGoalCount}/{selectedGoals.length} · 할 일 {completedCount}/
              {selectedTasks.length}
            </span>
          </footer>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f5f2ec] px-3 py-5 text-stone-900 sm:px-5 lg:px-6">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(54,128,101,0.15),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(195,102,78,0.16),transparent_30%)]" />

      <section className="relative mx-auto flex min-h-[calc(100vh-2.5rem)] w-full max-w-7xl items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="w-full rounded-[1.75rem] border border-white/80 bg-[#fffdf8]/90 p-3 shadow-notebook backdrop-blur sm:p-5"
        >
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(22rem,0.9fr)]">
            <section className="rounded-[1.25rem] border border-stone-200/80 bg-[linear-gradient(180deg,#fffefa_0%,#fbf7ef_100%)] p-3 shadow-inner sm:p-5">
              <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <h2 className="min-w-0 text-3xl font-semibold text-stone-950 sm:text-4xl">
                    {monthLabel}
                  </h2>
                  <button
                    onClick={() => moveMonth(-1)}
                    aria-label="이전 달"
                    title="이전 달"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    onClick={() => moveMonth(1)}
                    aria-label="다음 달"
                    title="다음 달"
                    className="flex h-11 w-11 items-center justify-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
                  >
                    <ChevronRight size={24} />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => selectDate(new Date())}
                    aria-label="오늘로 이동"
                    title="오늘로 이동"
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
                        <span className="mt-1 block text-[11px] opacity-75">
                          {weekActiveTasks}개
                        </span>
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

            <div className="grid gap-5">
              <section className="rounded-[1.25rem] border border-stone-200/80 bg-[linear-gradient(180deg,#fffefa_0%,#fbf7ef_100%)] p-5 shadow-inner sm:p-7">
                <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm">
                      <Flag size={22} />
                    </div>
                    <h1 className="text-3xl font-semibold tracking-normal text-stone-950">
                      월간 목표
                    </h1>
                    <p className="mt-2 text-sm text-stone-500">
                      {monthLabel} · 완료 {completedGoalCount}개 · 전체 {selectedGoals.length}개
                    </p>
                  </div>
                  <ProgressRing value={goalProgress} />
                </header>

                <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/75 p-2 shadow-sm sm:flex-row">
                  <input
                    value={newGoal}
                    onChange={(event) => setNewGoal(event.target.value)}
                    onKeyDown={handleGoalKeyDown}
                    placeholder={`${monthLabel} 목표를 적어보세요`}
                    className="min-h-12 flex-1 rounded-xl bg-transparent px-4 text-base text-stone-900 outline-none placeholder:text-stone-400"
                  />
                  <button
                    onClick={addGoal}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 font-medium text-white shadow-md shadow-emerald-900/15 transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-800 active:translate-y-0"
                  >
                    <Plus size={18} />
                    추가
                  </button>
                </div>

                <GoalList
                  goals={selectedGoals}
                  onToggle={toggleGoal}
                  onDelete={deleteGoal}
                />
              </section>

              <section className="rounded-[1.25rem] border border-stone-200/80 bg-[linear-gradient(180deg,#fffefa_0%,#fbf7ef_100%)] p-5 shadow-inner sm:p-7">
                <header className="mb-5 flex flex-col gap-5 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
                  <div>
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 shadow-sm sm:mx-0">
                      <ClipboardList size={22} />
                    </div>
                    <h1 className="text-3xl font-semibold tracking-normal text-stone-950">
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

                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/75 p-2 shadow-sm sm:flex-row">
                  <input
                    value={newTask}
                    onChange={(event) => setNewTask(event.target.value)}
                    onKeyDown={handleTaskKeyDown}
                    placeholder={`${selectedDateLabel} 할 일을 적어보세요`}
                    className="min-h-12 flex-1 rounded-xl bg-transparent px-4 text-base text-stone-900 outline-none placeholder:text-stone-400"
                  />
                  <button
                    onClick={addTask}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 font-medium text-white shadow-md shadow-stone-900/15 transition duration-200 hover:-translate-y-0.5 hover:bg-stone-800 active:translate-y-0"
                  >
                    <Plus size={18} />
                    추가
                  </button>
                </div>

                <TaskList
                  visibleTasks={visibleTasks}
                  onToggle={toggleTask}
                  onDelete={deleteTask}
                />

                <nav className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-stone-200 bg-white/70 p-2 shadow-sm">
                  {filters.map((filterName) => (
                    <button
                      key={filterName}
                      onClick={() => setFilter(filterName)}
                      className={`relative rounded-xl px-3 py-3 text-sm font-medium transition duration-200 ${
                        filter === filterName
                          ? "text-stone-950"
                          : "text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                      }`}
                    >
                      {filter === filterName && (
                        <motion.span
                          layoutId="active-filter"
                          className="absolute inset-0 rounded-xl bg-[#e9dfcf] shadow-sm"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        />
                      )}
                      <span className="relative">{filterName}</span>
                    </button>
                  ))}
                </nav>

                <button
                  onClick={submitWallpaper}
                  className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1f2933] px-5 font-semibold text-white shadow-md shadow-stone-900/15 transition duration-200 hover:-translate-y-0.5 hover:bg-[#111827] active:translate-y-0"
                >
                  <Send size={18} />
                  제출하고 노트북 배경화면으로 설정
                </button>
                {wallpaperStatus && (
                  <p className="mt-3 rounded-2xl bg-white/65 px-4 py-3 text-center text-sm font-medium text-stone-600">
                    {wallpaperStatus}
                  </p>
                )}
              </section>
            </div>
          </div>
        </motion.div>
      </section>
    </main>
  );
}

function GoalList({ goals, onToggle, onDelete }) {
  return (
    <div className="min-h-[12rem]">
      <AnimatePresence mode="popLayout">
        {goals.length > 0 ? (
          <motion.ul layout className="space-y-3">
            {goals.map((goal) => (
              <motion.li
                layout
                key={goal.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 20, scale: 0.98 }}
                transition={{ duration: 0.22 }}
                className="group flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white/80 p-3 shadow-task transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:bg-white"
              >
                <button
                  onClick={() => onToggle(goal.id)}
                  aria-label={goal.completed ? "진행 중으로 표시" : "완료로 표시"}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition duration-200 ${
                    goal.completed
                      ? "border-emerald-500 bg-emerald-500 text-white"
                      : "border-stone-300 bg-stone-50 text-transparent hover:border-emerald-500"
                  }`}
                >
                  <Check size={16} strokeWidth={3} />
                </button>

                <span
                  className={`min-w-0 flex-1 break-words text-left text-base transition duration-200 ${
                    goal.completed
                      ? "text-stone-400 line-through decoration-stone-400"
                      : "text-stone-800"
                  }`}
                >
                  {goal.label}
                </span>

                <button
                  onClick={() => onDelete(goal.id)}
                  aria-label="목표 삭제"
                  title="목표 삭제"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-400 opacity-70 transition duration-200 hover:bg-rose-50 hover:text-rose-500 hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <motion.div
            key="empty-goals"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex min-h-[12rem] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/40 px-6 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-sm">
              <ListChecks size={28} />
            </div>
            <h2 className="text-lg font-semibold text-stone-900">이 달의 목표가 없어요</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
              6월 목표, 7월 목표처럼 달마다 이루고 싶은 일을 적어보세요.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TaskList({ visibleTasks, onToggle, onDelete }) {
  return (
    <div className="min-h-[18rem]">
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
                className="group flex items-center gap-3 rounded-2xl border border-stone-200/80 bg-white/80 p-3 shadow-task transition duration-200 hover:-translate-y-1 hover:border-emerald-200 hover:bg-white"
              >
                <button
                  onClick={() => onToggle(task.id)}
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
                  onClick={() => onDelete(task.id)}
                  aria-label="할 일 삭제"
                  title="할 일 삭제"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-400 opacity-70 transition duration-200 hover:bg-rose-50 hover:text-rose-500 hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </motion.li>
            ))}
          </motion.ul>
        ) : (
          <motion.div
            key="empty-tasks"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex min-h-[18rem] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white/40 px-6 text-center"
          >
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f0e6d6] text-stone-700 shadow-sm">
              <Sparkles size={28} />
            </div>
            <h2 className="text-lg font-semibold text-stone-900">선택한 날짜에 할 일이 없어요</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
              달력에서 날짜를 고르고 그날 할 일을 추가해보세요.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
