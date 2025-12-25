// CRUD operations for Sessions
import { supabase } from './supabaseClient';

// Get all sessions
export const getAllSessions = async () => {
  const { data: sessions, error } = await supabase
    .from('session')
    .select('*')
    .order('date', { ascending: true });

  if (error) {
    console.error('Error fetching sessions:', error);
    throw error;
  }
  return sessions || [];
};

// Get a single session by ID
export const getSessionById = async (id) => {
  const { data: session, error } = await supabase
    .from('session')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching session:', error);
    throw error;
  }
  return session;
};

// Create a new session
export const createSession = async (sessionData) => {
  const { data: session, error } = await supabase
    .from('session')
    .insert(sessionData)
    .select()
    .single();

  if (error) {
    console.error('Error creating session:', error);
    throw error;
  }
  return session;
};

// Update an existing session
export const updateSession = async (id, updatedData) => {
  const { data: session, error } = await supabase
    .from('session')
    .update(updatedData)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    console.error('Error updating session:', error);
    throw error;
  }
  return session;
};

// Delete a session
export const deleteSession = async (id) => {
  const { error } = await supabase
    .from('session')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting session:', error);
    throw error;
  }
  return true;
};

// Create a trick_session entry
export const createTrickSession = async (trickSessionData) => {
  const { data: trickSession, error } = await supabase
    .from('trick_session')
    .insert(trickSessionData)
    .select()
    .single();

  if (error) {
    console.error('Error creating trick_session:', error);
    throw error;
  }
  return trickSession;
};

// Get all trick_session entries
export const getAllTrickSessions = async () => {
  const { data: trickSessions, error } = await supabase
    .from('trick_session')
    .select('*');

  if (error) {
    console.error('Error fetching trick_sessions:', error);
    throw error;
  }
  return trickSessions || [];
};

