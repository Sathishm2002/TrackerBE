const MS_PER_DAY = 1000 * 60 * 60 * 24;

function toUtcDay(input) {
  const date = new Date(input);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function addDays(date, days) {
  const result = toUtcDay(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

function diffInDays(fromDate, toDate) {
  return Math.round((toUtcDay(toDate) - toUtcDay(fromDate)) / MS_PER_DAY);
}

function formatIsoDate(date) {
  return toUtcDay(date).toISOString().slice(0, 10);
}

function getEffectivePeriodLength(period, defaultPeriodLength) {
  if (period.periodLength) return period.periodLength;
  if (period.startDate && period.endDate) {
    return Math.max(1, diffInDays(period.startDate, period.endDate) + 1);
  }
  return defaultPeriodLength;
}

function computeCycleStats(periodsDesc, settings) {
  const defaultCycle = settings?.defaultCycleLength ?? 28;
  const defaultPeriod = settings?.defaultPeriodLength ?? 5;
  const lutealPhase = settings?.lutealPhaseLength ?? 14;

  if (!periodsDesc || periodsDesc.length === 0) {
    return {
      totalCyclesLogged: 0,
      averageCycleLength: defaultCycle,
      averagePeriodLength: defaultPeriod,
      lastPeriod: null,
      nextPredictedPeriod: null,
      ovulationDate: null,
      fertileWindow: null,
      currentCycleDay: null,
      daysUntilNextPeriod: null,
      currentPhase: 'Unknown',
    };
  }

  const cycleLengths = [];
  for (let i = 0; i < periodsDesc.length - 1; i += 1) {
    const gap = diffInDays(periodsDesc[i + 1].startDate, periodsDesc[i].startDate);
    if (gap >= 15 && gap <= 60) {
      cycleLengths.push(gap);
    }
  }

  const averageCycleLength =
    cycleLengths.length > 0
      ? Math.round(cycleLengths.reduce((sum, len) => sum + len, 0) / cycleLengths.length)
      : defaultCycle;

  const periodLengths = periodsDesc
    .map((p) => getEffectivePeriodLength(p, defaultPeriod))
    .filter((len) => len >= 1 && len <= 15);

  const averagePeriodLength =
    periodLengths.length > 0
      ? Math.round(periodLengths.reduce((sum, len) => sum + len, 0) / periodLengths.length)
      : defaultPeriod;

  const latest = periodsDesc[0];
  const latestStart = toUtcDay(latest.startDate);
  const latestEnd = latest.endDate
    ? toUtcDay(latest.endDate)
    : addDays(latestStart, averagePeriodLength - 1);

  const nextStart = addDays(latestStart, averageCycleLength);
  const nextEnd = addDays(nextStart, averagePeriodLength - 1);

  const ovulationDate = addDays(nextStart, -lutealPhase);
  const fertileStart = addDays(ovulationDate, -5);
  const fertileEnd = addDays(ovulationDate, 1);

  const today = toUtcDay(new Date());
  const currentCycleDay = Math.max(1, diffInDays(latestStart, today) + 1);
  const daysUntilNextPeriod = diffInDays(today, nextStart);

  let currentPhase = 'Luteal';
  if (today >= latestStart && today <= latestEnd) {
    currentPhase = 'Menstrual';
  } else if (today > latestEnd && today < fertileStart) {
    currentPhase = 'Follicular';
  } else if (today >= fertileStart && today <= fertileEnd) {
    currentPhase = 'Ovulation';
  }

  return {
    totalCyclesLogged: periodsDesc.length,
    averageCycleLength,
    averagePeriodLength,
    lastPeriod: {
      _id: latest._id,
      startDate: formatIsoDate(latestStart),
      endDate: formatIsoDate(latestEnd),
      periodLength: getEffectivePeriodLength(latest, averagePeriodLength),
      flowIntensity: latest.flowIntensity,
      symptoms: latest.symptoms,
      mood: latest.mood,
    },
    nextPredictedPeriod: {
      startDate: formatIsoDate(nextStart),
      endDate: formatIsoDate(nextEnd),
    },
    ovulationDate: formatIsoDate(ovulationDate),
    fertileWindow: {
      startDate: formatIsoDate(fertileStart),
      endDate: formatIsoDate(fertileEnd),
    },
    currentCycleDay,
    daysUntilNextPeriod,
    currentPhase,
  };
}

function attachCycleLengths(periodsDesc, defaultPeriodLength = 5) {
  return periodsDesc.map((period, index) => {
    const plain = typeof period.toObject === 'function' ? period.toObject() : { ...period };
    const previousPeriod = periodsDesc[index + 1];
    const cycleLength = previousPeriod
      ? diffInDays(previousPeriod.startDate, period.startDate)
      : null;

    return {
      ...plain,
      periodLength: getEffectivePeriodLength(plain, defaultPeriodLength),
      cycleLength: cycleLength !== null && cycleLength > 0 ? cycleLength : null,
    };
  });
}

function buildCalendarMonth(periodsDesc, settings, year, month) {
  const stats = computeCycleStats(periodsDesc, settings);
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const defaultPeriod = stats.averagePeriodLength;

  // Project up to 3 future cycles from the latest period so future months also show predictions
  const predictedRanges = [];
  if (stats.nextPredictedPeriod) {
    let cursorStart = toUtcDay(stats.nextPredictedPeriod.startDate);
    for (let i = 0; i < 3; i += 1) {
      const cursorEnd = addDays(cursorStart, defaultPeriod - 1);
      const ovDate = addDays(cursorStart, -(settings?.lutealPhaseLength ?? 14));
      predictedRanges.push({
        start: cursorStart,
        end: cursorEnd,
        ovulation: ovDate,
        fertileStart: addDays(ovDate, -5),
        fertileEnd: addDays(ovDate, 1),
      });
      cursorStart = addDays(cursorStart, stats.averageCycleLength);
    }
  }

  const days = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const current = new Date(Date.UTC(year, month - 1, day));
    const iso = formatIsoDate(current);

    const matchedPeriod = periodsDesc.find((p) => {
      const start = toUtcDay(p.startDate);
      const end = p.endDate
        ? toUtcDay(p.endDate)
        : addDays(start, getEffectivePeriodLength(p, defaultPeriod) - 1);
      return current >= start && current <= end;
    });

    const isPredictedPeriod =
      !matchedPeriod &&
      predictedRanges.some((r) => current >= r.start && current <= r.end);

    const isOvulation = predictedRanges.some(
      (r) => formatIsoDate(r.ovulation) === iso
    );

    const isFertile = predictedRanges.some(
      (r) => current >= r.fertileStart && current <= r.fertileEnd
    );

    days.push({
      date: iso,
      day,
      isPeriod: Boolean(matchedPeriod),
      isPredictedPeriod,
      isOvulation,
      isFertile,
      periodId: matchedPeriod ? matchedPeriod._id : null,
      flowIntensity: matchedPeriod ? matchedPeriod.flowIntensity : null,
      symptoms: matchedPeriod ? matchedPeriod.symptoms : [],
      mood: matchedPeriod ? matchedPeriod.mood : '',
    });
  }

  return {
    year,
    month,
    stats,
    days,
  };
}

module.exports = {
  toUtcDay,
  addDays,
  diffInDays,
  formatIsoDate,
  computeCycleStats,
  attachCycleLengths,
  buildCalendarMonth,
};

