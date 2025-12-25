// CRUD operations for Trainers
import { supabase } from './supabaseClient';

// Get all trainers
export const getAllTrainers = async () => {
  const { data: trainers, error } = await supabase
    .from('trainer')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching trainers:', error);
    throw error;
  }
  return trainers || [];
};

// Create a new trainer
export const createTrainer = async (trainerData) => {
  const { data: trainer, error } = await supabase
    .from('trainer')
    .insert(trainerData)
    .select()
    .single();

  if (error) {
    console.error('Error creating trainer:', error);
    throw error;
  }
  return trainer;
};

