// Utility function to sort tricks: 1) starred, 2) most recent session, 3) alphabetical
export const sortTricks = (tricksList, sessionsList, trickSessionsList) => {
  // Create a map of trick_session_id -> trick_session data
  const tsMap = {};
  trickSessionsList.forEach(ts => {
    tsMap[ts.id] = ts;
  });

  // Create a map of trick_id -> most recent session date
  const trickMostRecentSessionMap = {};
  sessionsList.forEach(session => {
    const trickSessionIds = session.trick_session_ids || [];
    trickSessionIds.forEach(tsId => {
      const ts = tsMap[tsId];
      if (ts) {
        const trickId = ts.trick_id;
        const sessionDate = new Date(session.date);
        if (!trickMostRecentSessionMap[trickId] || sessionDate > new Date(trickMostRecentSessionMap[trickId])) {
          trickMostRecentSessionMap[trickId] = session.date;
        }
      }
    });
  });

  // Sort tricks
  return [...tricksList].sort((a, b) => {
    // 1. Sort by starred (starred first)
    const aStarred = a.is_starred || false;
    const bStarred = b.is_starred || false;
    if (aStarred !== bStarred) {
      return bStarred ? 1 : -1;
    }

    // 2. Sort by most recent session date (most recent first)
    const aMostRecent = trickMostRecentSessionMap[a.id];
    const bMostRecent = trickMostRecentSessionMap[b.id];
    if (aMostRecent && bMostRecent) {
      const dateDiff = new Date(bMostRecent) - new Date(aMostRecent);
      if (dateDiff !== 0) {
        return dateDiff;
      }
    } else if (aMostRecent) {
      return -1; // Tricks with sessions come before tricks without
    } else if (bMostRecent) {
      return 1;
    }

    // 3. Sort alphabetically by name
    return a.name.localeCompare(b.name);
  });
};

