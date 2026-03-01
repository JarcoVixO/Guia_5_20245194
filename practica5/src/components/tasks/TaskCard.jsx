import { Link } from 'react-router-dom';
import { updateTask, deleteTask } from '../../services/taskService';
import { CATEGORIES } from '../../utils/constants';
import { getDueDateLabel, isOverdue } from '../../utils/dateHelpers';

export default function TaskCard({ task }) {
  const category = CATEGORIES.find(c => c.id === task.category);

  const handleToggleComplete = async (e) => {
    e.preventDefault(); // Evitar que el Link navegue
    await updateTask(task.id, {
      completed: !task.completed
    });
  };

  const handleDelete = async (e) => {
    e.preventDefault();

    if (window.confirm('¿Estás seguro de eliminar esta tarea?')) {
      await deleteTask(task.id);
    }
  };

  return (
    <Link to={`/tasks/${task.id}`} className="block">
      <div className={`card hover:shadow-lg transition-shadow ${task.completed ? 'opacity-60' : ''} ${isOverdue(task.dueDate, task.completed) ? 'border-l-4 border-red-500' : ''}`}>
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-800">{task.title}</h3>

            {task.description && (
              <p className="text-gray-600 mt-2">{task.description}</p>
            )}

            <div className="flex flex-wrap gap-2 mt-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium bg-${category.color}-100 text-${category.color}-800`}>
                {category.label}
              </span>

              <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                task.completed
                  ? 'bg-green-100 text-green-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {task.completed ? 'Completada' : 'Pendiente'}
              </span>

              {task.dueDate && (
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  isOverdue(task.dueDate, task.completed)
                    ? 'bg-red-100 text-red-800'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  Vence: {getDueDateLabel(task.dueDate)}
                </span>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleToggleComplete}
              className={task.completed ? 'btn-secondary' : 'btn-primary'}
            >
              {task.completed ? 'Marcar pendiente' : 'Marcar completada'}
            </button>
            <button
              onClick={handleDelete}
              className="btn-danger"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </Link>
  );
}
