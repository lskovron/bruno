// CRUD operations for Tricks
import { supabase } from './supabaseClient';

// Get all tricks
export const getAllTricks = async () => {
  const { data: tricks, error } = await supabase
    .from('trick')
    .select('*')
    .order('priority', { ascending: true, nullsFirst: false });

  if (error) {
    console.error('Error fetching tricks:', error);
    throw error;
  }
  return tricks || [];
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

