import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, momentLocalizer, Views, View } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { 
  Plus, Edit, Trash2, Calendar as CalendarIcon, Clock, MapPin, 
  Bell, Repeat, Tag, Filter, Grid, List, Eye, Info, AlertCircle,
  User, Briefcase, Heart, DollarSign, Users, GraduationCap, Plane,
  Settings, Gift, Star, CreditCard, ChevronLeft, ChevronRight
} from 'lucide-react';
import { format, addDays, addWeeks, addMonths, addYears, isBefore, parseISO } from 'date-fns';
import DatePicker from '../components/ui/DatePicker';
import { useDatabase } from '../context/DatabaseContext';
import { CalendarEvent, EventCategory } from '../types';

const localizer = momentLocalizer(moment);

const EventCalendar: React.FC = () => {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [eventCategories, setEventCategories] = useState<EventCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>(Views.MONTH);
  const [date, setDate] = useState(new Date());
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [showEventDetails, setShowEventDetails] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [eventFormData, setEventFormData] = useState({
    title: '',
    description: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '10:00',
    is_all_day: false,
    category: '',
    location: '',
    is_recurring: false,
    recurrence_type: 'weekly' as 'daily' | 'weekly' | 'monthly' | 'yearly',
    recurrence_interval: 1,
    recurrence_end_date: '',
    recurrence_count: '',
    reminder_minutes: 15,
    priority: 'medium' as 'low' | 'medium' | 'high',
    status: 'scheduled' as 'scheduled' | 'completed' | 'cancelled'
  });

  const [categoryFormData, setCategoryFormData] = useState({
    name: '',
    color: '#3B82F6',
    icon: 'Calendar',
    description: ''
  });

  const { executeQuery, executeTransaction } = useDatabase();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [eventsData, categoriesData] = await Promise.all([
        executeQuery('SELECT * FROM calendar_events ORDER BY start_date'),
        executeQuery('SELECT * FROM event_categories ORDER BY name')
      ]);

      setEvents(eventsData);
      setEventCategories(categoriesData);

      if (categoriesData.length > 0) {
        setEventFormData(prev => ({ ...prev, category: categoriesData[0].name }));
      }
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Generate recurring events
  const generateRecurringEvents = (baseEvent: CalendarEvent): CalendarEvent[] => {
    if (!baseEvent.is_recurring || !baseEvent.recurrence_type) {
      return [baseEvent];
    }

    const recurringEvents: CalendarEvent[] = [baseEvent];
    const startDate = new Date(baseEvent.start_date);
    const endDate = new Date(baseEvent.end_date);
    const duration = endDate.getTime() - startDate.getTime();

    let currentDate = new Date(startDate);
    let count = 1;
    const maxCount = baseEvent.recurrence_count || 100; // Limit to prevent infinite loops
    const endRecurrence = baseEvent.recurrence_end_date ? new Date(baseEvent.recurrence_end_date) : addYears(startDate, 2);

    while (count < maxCount && isBefore(currentDate, endRecurrence)) {
      switch (baseEvent.recurrence_type) {
        case 'daily':
          currentDate = addDays(currentDate, baseEvent.recurrence_interval || 1);
          break;
        case 'weekly':
          currentDate = addWeeks(currentDate, baseEvent.recurrence_interval || 1);
          break;
        case 'monthly':
          currentDate = addMonths(currentDate, baseEvent.recurrence_interval || 1);
          break;
        case 'yearly':
          currentDate = addYears(currentDate, baseEvent.recurrence_interval || 1);
          break;
      }

      if (isBefore(currentDate, endRecurrence)) {
        const newEndDate = new Date(currentDate.getTime() + duration);
        
        recurringEvents.push({
          ...baseEvent,
          id: `${baseEvent.id}_${count}`,
          start_date: currentDate.toISOString().split('T')[0],
          end_date: newEndDate.toISOString().split('T')[0],
          parent_event_id: baseEvent.id
        });
      }

      count++;
    }

    return recurringEvents;
  };

  // Convert events for react-big-calendar
  const calendarEvents = useMemo(() => {
    let allEvents: CalendarEvent[] = [];
    
    // Generate all events including recurring ones
    events.forEach(event => {
      if (!event.parent_event_id) { // Only process parent events
        allEvents = allEvents.concat(generateRecurringEvents(event));
      }
    });

    // Filter by category if selected
    if (filterCategory) {
      allEvents = allEvents.filter(event => event.category === filterCategory);
    }

    return allEvents.map(event => {
      const category = eventCategories.find(cat => cat.name === event.category);
      const startDateTime = event.is_all_day 
        ? new Date(event.start_date)
        : new Date(`${event.start_date}T${event.start_time || '00:00'}`);
      const endDateTime = event.is_all_day
        ? new Date(event.end_date)
        : new Date(`${event.end_date}T${event.end_time || '23:59'}`);

      return {
        id: event.id,
        title: event.title,
        start: startDateTime,
        end: endDateTime,
        allDay: event.is_all_day,
        resource: event,
        style: {
          backgroundColor: category?.color || event.color,
          borderColor: category?.color || event.color,
          color: '#ffffff'
        }
      };
    });
  }, [events, eventCategories, filterCategory]);

  const handleEventSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!eventFormData.title || !eventFormData.category) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      const now = new Date().toISOString();
      const category = eventCategories.find(cat => cat.name === eventFormData.category);
      const color = category?.color || '#3B82F6';

      if (editingEvent) {
        await executeTransaction([
          {
            sql: `UPDATE calendar_events SET 
                  title = ?, description = ?, start_date = ?, end_date = ?, start_time = ?, end_time = ?,
                  is_all_day = ?, category = ?, color = ?, location = ?, is_recurring = ?,
                  recurrence_type = ?, recurrence_interval = ?, recurrence_end_date = ?, recurrence_count = ?,
                  reminder_minutes = ?, priority = ?, status = ?, updated_at = ?
                  WHERE id = ?`,
            params: [
              eventFormData.title,
              eventFormData.description || null,
              eventFormData.start_date,
              eventFormData.end_date,
              eventFormData.is_all_day ? null : eventFormData.start_time,
              eventFormData.is_all_day ? null : eventFormData.end_time,
              eventFormData.is_all_day,
              eventFormData.category,
              color,
              eventFormData.location || null,
              eventFormData.is_recurring,
              eventFormData.is_recurring ? eventFormData.recurrence_type : null,
              eventFormData.is_recurring ? eventFormData.recurrence_interval : null,
              eventFormData.is_recurring && eventFormData.recurrence_end_date ? eventFormData.recurrence_end_date : null,
              eventFormData.is_recurring && eventFormData.recurrence_count ? parseInt(eventFormData.recurrence_count) : null,
              eventFormData.reminder_minutes,
              eventFormData.priority,
              eventFormData.status,
              now,
              editingEvent.id
            ]
          }
        ]);
      } else {
        const id = crypto.randomUUID();
        await executeTransaction([
          {
            sql: `INSERT INTO calendar_events 
                  (id, title, description, start_date, end_date, start_time, end_time, is_all_day,
                   category, color, location, is_recurring, recurrence_type, recurrence_interval,
                   recurrence_end_date, recurrence_count, reminder_minutes, priority, status, created_at, updated_at)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            params: [
              id,
              eventFormData.title,
              eventFormData.description || null,
              eventFormData.start_date,
              eventFormData.end_date,
              eventFormData.is_all_day ? null : eventFormData.start_time,
              eventFormData.is_all_day ? null : eventFormData.end_time,
              eventFormData.is_all_day,
              eventFormData.category,
              color,
              eventFormData.location || null,
              eventFormData.is_recurring,
              eventFormData.is_recurring ? eventFormData.recurrence_type : null,
              eventFormData.is_recurring ? eventFormData.recurrence_interval : null,
              eventFormData.is_recurring && eventFormData.recurrence_end_date ? eventFormData.recurrence_end_date : null,
              eventFormData.is_recurring && eventFormData.recurrence_count ? parseInt(eventFormData.recurrence_count) : null,
              eventFormData.reminder_minutes,
              eventFormData.priority,
              eventFormData.status,
              now,
              now
            ]
          }
        ]);
      }

      await loadData();
      resetEventForm();
    } catch (error) {
      console.error('Error saving event:', error);
      alert('Error saving event. Please try again.');
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!categoryFormData.name) {
      alert('Please enter a category name');
      return;
    }

    try {
      const now = new Date().toISOString();
      const id = crypto.randomUUID();

      await executeTransaction([
        {
          sql: `INSERT INTO event_categories 
                (id, name, color, icon, description, is_default, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          params: [
            id,
            categoryFormData.name,
            categoryFormData.color,
            categoryFormData.icon,
            categoryFormData.description || null,
            false,
            now,
            now
          ]
        }
      ]);

      await loadData();
      resetCategoryForm();
    } catch (error) {
      console.error('Error saving category:', error);
      alert('Error saving category. Please try again.');
    }
  };

  const deleteEvent = async (eventId: string) => {
    if (!confirm('Are you sure you want to delete this event?')) return;

    try {
      await executeTransaction([
        { sql: 'DELETE FROM calendar_events WHERE id = ? OR parent_event_id = ?', params: [eventId, eventId] }
      ]);
      await loadData();
      setShowEventDetails(false);
    } catch (error) {
      console.error('Error deleting event:', error);
    }
  };

  const resetEventForm = () => {
    setEventFormData({
      title: '',
      description: '',
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0],
      start_time: '09:00',
      end_time: '10:00',
      is_all_day: false,
      category: eventCategories[0]?.name || '',
      location: '',
      is_recurring: false,
      recurrence_type: 'weekly',
      recurrence_interval: 1,
      recurrence_end_date: '',
      recurrence_count: '',
      reminder_minutes: 15,
      priority: 'medium',
      status: 'scheduled'
    });
    setEditingEvent(null);
    setShowEventForm(false);
  };

  const resetCategoryForm = () => {
    setCategoryFormData({
      name: '',
      color: '#3B82F6',
      icon: 'Calendar',
      description: ''
    });
    setShowCategoryForm(false);
  };

  const editEvent = (event: CalendarEvent) => {
    setEditingEvent(event);
    setEventFormData({
      title: event.title,
      description: event.description || '',
      start_date: event.start_date,
      end_date: event.end_date,
      start_time: event.start_time || '09:00',
      end_time: event.end_time || '10:00',
      is_all_day: event.is_all_day,
      category: event.category,
      location: event.location || '',
      is_recurring: event.is_recurring,
      recurrence_type: event.recurrence_type || 'weekly',
      recurrence_interval: event.recurrence_interval || 1,
      recurrence_end_date: event.recurrence_end_date || '',
      recurrence_count: event.recurrence_count?.toString() || '',
      reminder_minutes: event.reminder_minutes || 15,
      priority: event.priority,
      status: event.status
    });
    setShowEventForm(true);
  };

  const handleSelectEvent = (event: any) => {
    setSelectedEvent(event.resource);
    setShowEventDetails(true);
  };

  const handleSelectSlot = ({ start, end }: { start: Date; end: Date }) => {
    setEventFormData(prev => ({
      ...prev,
      start_date: format(start, 'yyyy-MM-dd'),
      end_date: format(end, 'yyyy-MM-dd'),
      start_time: format(start, 'HH:mm'),
      end_time: format(end, 'HH:mm')
    }));
    setShowEventForm(true);
  };

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Calendar': CalendarIcon,
      'User': User,
      'Briefcase': Briefcase,
      'Heart': Heart,
      'DollarSign': DollarSign,
      'Users': Users,
      'GraduationCap': GraduationCap,
      'Plane': Plane,
      'Settings': Settings,
      'Gift': Gift,
      'Star': Star,
      'CreditCard': CreditCard
    };
    return iconMap[iconName] || CalendarIcon;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400';
      case 'medium':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400';
      case 'low':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-400';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400';
      case 'cancelled':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400';
      case 'scheduled':
      default:
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400';
    }
  };

  const getEventStats = () => {
    const today = new Date();
    const thisMonth = events.filter(event => {
      const eventDate = new Date(event.start_date);
      return eventDate.getMonth() === today.getMonth() && eventDate.getFullYear() === today.getFullYear();
    });

    const upcoming = events.filter(event => {
      const eventDate = new Date(event.start_date);
      return eventDate > today;
    });

    const overdue = events.filter(event => {
      const eventDate = new Date(event.start_date);
      return eventDate < today && event.status === 'scheduled';
    });

    return {
      totalEvents: events.length,
      thisMonth: thisMonth.length,
      upcoming: upcoming.length,
      overdue: overdue.length
    };
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const stats = getEventStats();

  return (
    <div className="bg-gray-50 dark:bg-gray-900 min-h-full">
      <div className="p-6 space-y-6">
        {/* Information Banner */}
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
          <div className="flex items-center space-x-3">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-medium text-blue-800 dark:text-blue-300">Information Only</h3>
              <p className="text-sm text-blue-600 dark:text-blue-400">
                This calendar is for information tracking only. All events are manually entered with no automatic updates or integrations.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {events.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Total Events</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalEvents}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <CalendarIcon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">This Month</p>
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">{stats.thisMonth}</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                  <Clock className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Upcoming</p>
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.upcoming}</p>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                  <Bell className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-400">Overdue</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.overdue}</p>
                </div>
                <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                  <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
            {/* Filters */}
            <div className="flex items-center space-x-4">
              <div>
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">All Categories</option>
                  {eventCategories.map((category) => (
                    <option key={category.id} value={category.name}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => setShowCategoryForm(true)}
                className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                <Tag className="w-4 h-4 mr-2" />
                Add Category
              </button>
              <button
                onClick={() => setShowEventForm(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Event
              </button>
            </div>
          </div>
        </div>

        {/* Add Category Form */}
        {showCategoryForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Add New Category</h3>
            
            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category Name *
                  </label>
                  <input
                    type="text"
                    value={categoryFormData.name}
                    onChange={(e) => setCategoryFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="e.g., Meetings"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Color
                  </label>
                  <input
                    type="color"
                    value={categoryFormData.color}
                    onChange={(e) => setCategoryFormData(prev => ({ ...prev, color: e.target.value }))}
                    className="w-full h-10 border border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Description
                  </label>
                  <textarea
                    value={categoryFormData.description}
                    onChange={(e) => setCategoryFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={2}
                    placeholder="Category description"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Add Category
                </button>
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Add/Edit Event Form */}
        {showEventForm && (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {editingEvent ? 'Edit Event' : 'Add New Event'}
            </h3>
            
            <form onSubmit={handleEventSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    value={eventFormData.title}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Enter event title"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={eventFormData.category}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  >
                    <option value="">Select a category</option>
                    {eventCategories.map((category) => (
                      <option key={category.id} value={category.name}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={eventFormData.priority}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, priority: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Start Date *
                  </label>
                  <DatePicker
                    value={eventFormData.start_date}
                    onChange={(date) => setEventFormData(prev => ({ ...prev, start_date: date }))}
                    placeholder="Select start date"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    End Date *
                  </label>
                  <DatePicker
                    value={eventFormData.end_date}
                    onChange={(date) => setEventFormData(prev => ({ ...prev, end_date: date }))}
                    placeholder="Select end date"
                    required
                  />
                </div>

                <div className="flex items-center space-x-2 md:col-span-2">
                  <input
                    type="checkbox"
                    id="is_all_day"
                    checked={eventFormData.is_all_day}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, is_all_day: e.target.checked }))}
                    className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_all_day" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    All Day Event
                  </label>
                </div>

                {!eventFormData.is_all_day && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Start Time
                      </label>
                      <input
                        type="time"
                        value={eventFormData.start_time}
                        onChange={(e) => setEventFormData(prev => ({ ...prev, start_time: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        End Time
                      </label>
                      <input
                        type="time"
                        value={eventFormData.end_time}
                        onChange={(e) => setEventFormData(prev => ({ ...prev, end_time: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={eventFormData.location}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    placeholder="Event location"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Reminder (minutes before)
                  </label>
                  <select
                    value={eventFormData.reminder_minutes}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, reminder_minutes: parseInt(e.target.value) }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value={0}>No reminder</option>
                    <option value={5}>5 minutes</option>
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={60}>1 hour</option>
                    <option value={120}>2 hours</option>
                    <option value={1440}>1 day</option>
                  </select>
                </div>

                {/* Recurring Event Options */}
                <div className="flex items-center space-x-2 md:col-span-2">
                  <input
                    type="checkbox"
                    id="is_recurring"
                    checked={eventFormData.is_recurring}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, is_recurring: e.target.checked }))}
                    className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="is_recurring" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Recurring Event
                  </label>
                </div>

                {eventFormData.is_recurring && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Repeat
                      </label>
                      <select
                        value={eventFormData.recurrence_type}
                        onChange={(e) => setEventFormData(prev => ({ ...prev, recurrence_type: e.target.value as any }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Every
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="365"
                        value={eventFormData.recurrence_interval}
                        onChange={(e) => setEventFormData(prev => ({ ...prev, recurrence_interval: parseInt(e.target.value) }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        End Recurrence Date
                      </label>
                      <DatePicker
                        value={eventFormData.recurrence_end_date}
                        onChange={(date) => setEventFormData(prev => ({ ...prev, recurrence_end_date: date }))}
                        placeholder="Select end date (optional)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Or Max Occurrences
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="1000"
                        value={eventFormData.recurrence_count}
                        onChange={(e) => setEventFormData(prev => ({ ...prev, recurrence_count: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                        placeholder="Max occurrences"
                      />
                    </div>
                  </>
                )}

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Description
                  </label>
                  <textarea
                    value={eventFormData.description}
                    onChange={(e) => setEventFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                    rows={3}
                    placeholder="Event description"
                  />
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  type="submit"
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  {editingEvent ? 'Update Event' : 'Add Event'}
                </button>
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Calendar */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <div style={{ height: '600px' }}>
            <Calendar
              localizer={localizer}
              events={calendarEvents}
              startAccessor="start"
              endAccessor="end"
              style={{ height: '100%' }}
              onSelectEvent={handleSelectEvent}
              onSelectSlot={handleSelectSlot}
              selectable
              popup
              views={['month', 'week', 'day', 'agenda']}
              view={view}
              onView={setView}
              date={date}
              onNavigate={setDate}
              eventPropGetter={(event) => ({
                style: event.style
              })}
              className="dark:text-white"
            />
          </div>
        </div>

        {/* Event Details Modal */}
        {showEventDetails && selectedEvent && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{selectedEvent.title}</h3>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        editEvent(selectedEvent);
                        setShowEventDetails(false);
                      }}
                      className="p-1 text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteEvent(selectedEvent.id)}
                      className="p-1 text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setShowEventDetails(false)}
                      className="p-1 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 rounded"
                    >
                      ×
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <CalendarIcon className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {format(new Date(selectedEvent.start_date), 'MMM d, yyyy')}
                      {selectedEvent.start_date !== selectedEvent.end_date && 
                        ` - ${format(new Date(selectedEvent.end_date), 'MMM d, yyyy')}`}
                    </span>
                  </div>

                  {!selectedEvent.is_all_day && (
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        {selectedEvent.start_time} - {selectedEvent.end_time}
                      </span>
                    </div>
                  )}

                  {selectedEvent.location && (
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">{selectedEvent.location}</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Tag className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                    <span className={`text-xs px-2 py-1 rounded-full`} style={{ backgroundColor: selectedEvent.color + '20', color: selectedEvent.color }}>
                      {selectedEvent.category}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Priority:</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${getPriorityColor(selectedEvent.priority)}`}>
                      {selectedEvent.priority.charAt(0).toUpperCase() + selectedEvent.priority.slice(1)}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                    <span className={`text-xs px-2 py-1 rounded-full ${getStatusColor(selectedEvent.status)}`}>
                      {selectedEvent.status.charAt(0).toUpperCase() + selectedEvent.status.slice(1)}
                    </span>
                  </div>

                  {selectedEvent.is_recurring && (
                    <div className="flex items-center space-x-2">
                      <Repeat className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Repeats {selectedEvent.recurrence_type} 
                        {selectedEvent.recurrence_interval && selectedEvent.recurrence_interval > 1 && 
                          ` (every ${selectedEvent.recurrence_interval})`}
                      </span>
                    </div>
                  )}

                  {selectedEvent.reminder_minutes && selectedEvent.reminder_minutes > 0 && (
                    <div className="flex items-center space-x-2">
                      <Bell className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                      <span className="text-sm text-gray-600 dark:text-gray-400">
                        Reminder: {selectedEvent.reminder_minutes} minutes before
                      </span>
                    </div>
                  )}

                  {selectedEvent.description && (
                    <div className="border-t dark:border-gray-600 pt-3">
                      <p className="text-sm text-gray-600 dark:text-gray-400">{selectedEvent.description}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EventCalendar;