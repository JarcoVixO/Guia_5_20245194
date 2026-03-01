import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  getDoc
} from 'firebase/firestore';
import { db } from './firebase';

const TASKS_COLLECTION = 'tasks';

/**
 * Suscribirse a las tareas del usuario en tiempo real
 * @param {string} userId - ID del usuario
 * @param {function} callback - Función que se ejecuta cuando cambian las tareas
 * @param {function} onError - Función que se ejecuta si ocurre un error en la suscripción
 * @returns {function} Función para desuscribirse
 */
export const subscribeToTasks = (userId, callback, onError = () => {}) => {
  const q = query(
    collection(db, TASKS_COLLECTION),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );

  const mapSnapshotToTasks = (snapshot) =>
    snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      // Convertir Timestamps de Firestore a objetos Date de JavaScript
      createdAt: doc.data().createdAt?.toDate(),
      dueDate: doc.data().dueDate?.toDate()
    }));

  // onSnapshot escucha cambios en tiempo real y retorna función para desuscribirse
  let fallbackUnsubscribe = null;
  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      callback(mapSnapshotToTasks(snapshot));
    },
    (error) => {
      // Si falta índice compuesto, usar fallback sin orderBy
      if (error.code === 'failed-precondition') {
        const fallbackQuery = query(
          collection(db, TASKS_COLLECTION),
          where('userId', '==', userId)
        );

        fallbackUnsubscribe = onSnapshot(
          fallbackQuery,
          (snapshot) => {
            const tasks = mapSnapshotToTasks(snapshot).sort((a, b) => {
              const aTime = a.createdAt ? a.createdAt.getTime() : 0;
              const bTime = b.createdAt ? b.createdAt.getTime() : 0;
              return bTime - aTime;
            });
            callback(tasks);
          },
          (fallbackError) => {
            console.error('Error subscribing to tasks (fallback):', fallbackError);
            onError(fallbackError);
          }
        );
        return;
      }

      console.error('Error subscribing to tasks:', error);
      onError(error);
    }
  );

  return () => {
    unsubscribe();
    if (fallbackUnsubscribe) {
      fallbackUnsubscribe();
    }
  };
};

/**
 * Crear una nueva tarea
 */
export const createTask = async (userId, taskData) => {
  try {
    const docRef = await addDoc(collection(db, TASKS_COLLECTION), {
      ...taskData,
      userId,
      completed: false,
      createdAt: serverTimestamp() // Timestamp del servidor (más confiable)
    });

    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating task:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Actualizar una tarea existente
 */
export const updateTask = async (taskId, updates) => {
  try {
    const taskRef = doc(db, TASKS_COLLECTION, taskId);
    await updateDoc(taskRef, updates);
    return { success: true };
  } catch (error) {
    console.error('Error updating task:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Eliminar una tarea
 */
export const deleteTask = async (taskId) => {
  try {
    await deleteDoc(doc(db, TASKS_COLLECTION, taskId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting task:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Obtener una tarea específica por ID
 */
export const getTaskById = async (taskId) => {
  try {
    const taskDoc = await getDoc(doc(db, TASKS_COLLECTION, taskId));

    if (taskDoc.exists()) {
      return {
        success: true,
        task: {
          id: taskDoc.id,
          ...taskDoc.data(),
          createdAt: taskDoc.data().createdAt?.toDate(),
          dueDate: taskDoc.data().dueDate?.toDate()
        }
      };
    } else {
      return { success: false, error: 'Tarea no encontrada' };
    }
  } catch (error) {
    console.error('Error getting task:', error);
    return { success: false, error: error.message };
  }
};
