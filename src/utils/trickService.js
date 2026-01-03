// CRUD operations for Tricks
import { supabase } from './supabaseClient';
import { getAllTrickSessions } from './sessionService';

// Get all tricks
export const getAllTricks = async () => {
  const { data: tricks, error } = await supabase
    .from('trick')
    .select('*');

  if (error) {
    console.error('Error fetching tricks:', error);
    throw error;
  }

  // Fetch trick_session data to get most recent created_at for each trick
  const trickSessions = await getAllTrickSessions();
  
  // Create a map of trick_id -> most recent created_at
  const trickLastAddedMap = {};
  trickSessions.forEach(ts => {
    const trickId = ts.trick_id;
    const createdAt = new Date(ts.created_at);
    if (!trickLastAddedMap[trickId] || createdAt > new Date(trickLastAddedMap[trickId])) {
      trickLastAddedMap[trickId] = ts.created_at;
    }
  });

  // Sort tricks: first by is_starred (starred first), then by most recent trick_session created_at (most recent first)
  const sortedTricks = [...(tricks || [])].sort((a, b) => {
    // First sort by is_starred (starred tricks first)
    const aStarred = a.is_starred || false;
    const bStarred = b.is_starred || false;
    if (aStarred !== bStarred) {
      return bStarred ? 1 : -1; // true (starred) comes before false (not starred)
    }

    // Then sort by most recent trick_session created_at (most recent first)
    const aLastAdded = trickLastAddedMap[a.id];
    const bLastAdded = trickLastAddedMap[b.id];
    
    if (aLastAdded && bLastAdded) {
      return new Date(bLastAdded) - new Date(aLastAdded); // Most recent first
    }
    if (aLastAdded) return -1; // Tricks with sessions come before tricks without
    if (bLastAdded) return 1;
    return 0; // Both have no sessions, maintain original order
  });

  return sortedTricks;
};

// Get a single trick by ID
export const getTrickById = async (id) => {
  const { data: trick, error } = await supabase
    .from('trick')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching trick:', error);
    throw error;
  }
  return trick;
};

// Create a new trick
export const createTrick = async (trickData) => {
  const { data: trick, error } = await supabase
    .from('trick')
    .insert(trickData)
    .select()
    .single();

  if (error) {
    console.error('Error creating trick:', error);
    throw error;
  }
  return trick;
};

// Update an existing trick
export const updateTrick = async (id, updatedData) => {
  const { data: trick, error } = await supabase
    .from('trick')
    .update(updatedData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating trick:', error);
    throw error;
  }
  return trick;
};

// Delete a trick
export const deleteTrick = async (id) => {
  const { error } = await supabase
    .from('trick')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting trick:', error);
    throw error;
  }
  return true;
};

