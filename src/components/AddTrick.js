import React, { useState, useEffect } from 'react';
import { createTrick, getAllTricks } from '../utils/trickService';

function AddTrick() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tricks, setTricks] = useState([]);
  const [loadingTricks, setLoadingTricks] = useState(true);

  useEffect(() => {
    fetchTricks();
  }, []);

  const fetchTricks = async () => {
    try {
      setLoadingTricks(true);
      const allTricks = await getAllTricks();
      // Sort by priority (ascending, lower numbers first)
      const sortedTricks = [...allTricks].sort((a, b) => {
        const priorityA = a.priority ?? 999; // Treat null/undefined as high priority
        const priorityB = b.priority ?? 999;
        return priorityA - priorityB;
      });
      setTricks(sortedTricks);
    } catch (err) {
      console.error('Error fetching tricks:', err);
    } finally {
      setLoadingTricks(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    try {
      await createTrick({
        name: name.trim(),
        description: description.trim() || null,
        priority: parseInt(priority, 10) || 1
      });
      setSuccess(true);
      setName('');
      setDescription('');
      setPriority('1');
      // Refresh the tricks list
      await fetchTricks();
    } catch (err) {
      setError(err.message || 'Failed to create trick');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Add Trick</h1>
      <form onSubmit={handleSubmit}>
        {error && (
          <div style={{ color: 'red', marginBottom: '10px' }}>
            {error}
          </div>
        )}
        {success && (
          <div style={{ color: 'green', marginBottom: '10px' }}>
            Trick created successfully!
          </div>
        )}
        <div>
          <label htmlFor="name">
            Name <span style={{ color: 'red' }}>*</span>
          </label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={loading}
          />
        </div>
        <div>
          <label htmlFor="priority">
            Priority <span style={{ color: 'red' }}>*</span>
          </label>
          <input
            type="number"
            id="priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            required
            disabled={loading}
            min="1"
            step="1"
          />
        </div>
        <div>
          <label htmlFor="description">Description (optional)</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
          />
        </div>
        <button type="submit" disabled={loading}>
          {loading ? 'Saving...' : 'Save'}
        </button>
      </form>

      <div style={{ marginTop: '40px' }}>
        <h2>Existing Tricks</h2>
        {loadingTricks ? (
          <p>Loading tricks...</p>
        ) : tricks.length === 0 ? (
          <p>No tricks yet. Create one above!</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #ccc' }}>
                <th style={{ textAlign: 'left', padding: '10px' }}>Priority</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>Name</th>
                <th style={{ textAlign: 'left', padding: '10px' }}>Description</th>
              </tr>
            </thead>
            <tbody>
              {tricks.map((trick) => (
                <tr key={trick.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '10px' }}>{trick.priority ?? '-'}</td>
                  <td style={{ padding: '10px' }}>{trick.name}</td>
                  <td style={{ padding: '10px' }}>{trick.description || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AddTrick;

