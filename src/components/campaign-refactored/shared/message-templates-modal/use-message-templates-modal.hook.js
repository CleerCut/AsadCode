import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from "@/provider/features/message-templates/message-templates.slice";
import {
  DEFAULT_MESSAGE_TEMPLATE_CATEGORY,
  MESSAGE_TEMPLATE_LOCKED_GREETING,
} from "@/common/constants/message-template.constant";
import {
  buildTemplateMessage,
  composeTemplateBody,
  groupTemplatesByCategory,
  normalizeTemplateCategory,
  stripLockedTemplateGreeting,
} from "@/common/utils/message-template.util";

const getEmptyFormData = (category = DEFAULT_MESSAGE_TEMPLATE_CATEGORY) => ({
  name: "",
  body: "",
  category: normalizeTemplateCategory(category),
});

const useMessageTemplatesModal = (
  isOpen,
  onSelectTemplate,
  creatorName,
  keepPlaceholders = false,
  draftBody = null
) => {
  const dispatch = useDispatch();
  const { templates, getAllTemplates: getAllTemplatesState } = useSelector(
    (state) => state.messageTemplates
  );

  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [formData, setFormData] = useState(getEmptyFormData);
  const [deleteTemplateId, setDeleteTemplateId] = useState(null);
  const prevCreatingRef = useRef(false);
  const prevUpdatingRef = useRef(false);

  const isLoading = getAllTemplatesState.isLoading;
  const isCreating = useSelector((state) => state.messageTemplates.createTemplate.isLoading);
  const isUpdating = useSelector((state) => state.messageTemplates.updateTemplate.isLoading);
  const isDeleting = useSelector((state) => state.messageTemplates.deleteTemplate.isLoading);
  const createSuccess = useSelector((state) => state.messageTemplates.createTemplate.isSuccess);
  const updateSuccess = useSelector((state) => state.messageTemplates.updateTemplate.isSuccess);

  const templatesByCategory = useMemo(() => groupTemplatesByCategory(templates), [templates]);
  const lockedGreeting = MESSAGE_TEMPLATE_LOCKED_GREETING;

  useEffect(() => {
    if (isOpen) {
      dispatch(getAllTemplates());
    }
  }, [isOpen, dispatch]);

  useEffect(() => {
    if (!isOpen) {
      setShowForm(false);
      setEditingTemplate(null);
      setFormData(getEmptyFormData());
      setDeleteTemplateId(null);
      return;
    }

    if (draftBody == null) return;

    setShowForm(true);
    setEditingTemplate(null);
    setFormData({
      name: "",
      body: stripLockedTemplateGreeting(draftBody),
      category: normalizeTemplateCategory(DEFAULT_MESSAGE_TEMPLATE_CATEGORY),
    });
  }, [isOpen, draftBody]);

  useEffect(() => {
    if (prevCreatingRef.current && !isCreating && createSuccess) {
      setShowForm(false);
      setEditingTemplate(null);
      setFormData(getEmptyFormData());
    }
    prevCreatingRef.current = isCreating;
  }, [isCreating, createSuccess]);

  useEffect(() => {
    if (prevUpdatingRef.current && !isUpdating && updateSuccess) {
      setShowForm(false);
      setEditingTemplate(null);
      setFormData(getEmptyFormData());
    }
    prevUpdatingRef.current = isUpdating;
  }, [isUpdating, updateSuccess]);

  const handleCreateInCategory = useCallback((category) => {
    setShowForm(true);
    setEditingTemplate(null);
    setFormData(getEmptyFormData(category));
  }, []);

  const handleEdit = useCallback((template) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      body: stripLockedTemplateGreeting(template.body),
      category: normalizeTemplateCategory(template.category),
    });
    setShowForm(true);
  }, []);

  const handleDeleteClick = useCallback((templateId) => {
    setDeleteTemplateId(templateId);
  }, []);

  const handleCancelDelete = useCallback(() => {
    setDeleteTemplateId(null);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deleteTemplateId) {
      dispatch(deleteTemplate(deleteTemplateId));
      setDeleteTemplateId(null);
    }
  }, [deleteTemplateId, dispatch]);

  const handleSubmit = useCallback(() => {
    if (!formData.name.trim() || !formData.body.trim()) {
      return;
    }

    const payload = {
      name: formData.name.trim(),
      body: composeTemplateBody(formData.body),
      category: normalizeTemplateCategory(formData.category),
    };

    if (editingTemplate) {
      dispatch(
        updateTemplate({
          templateId: editingTemplate.id,
          templateData: payload,
        })
      );
      return;
    }

    dispatch(createTemplate(payload));
  }, [formData, editingTemplate, dispatch]);

  const handleCancel = useCallback(() => {
    setShowForm(false);
    setEditingTemplate(null);
    setFormData(getEmptyFormData());
  }, []);

  const handleSelectTemplate = useCallback(
    (template) => {
      const message = keepPlaceholders
        ? composeTemplateBody(template?.body || "")
        : buildTemplateMessage(template, creatorName);
      onSelectTemplate(message);
    },
    [creatorName, keepPlaceholders, onSelectTemplate]
  );

  return {
    templatesByCategory,
    isLoading,
    isCreating,
    isUpdating,
    isDeleting,
    showForm,
    editingTemplate,
    formData,
    setFormData,
    deleteTemplateId,
    lockedGreeting,
    handleCreateInCategory,
    handleEdit,
    handleDeleteClick,
    handleCancelDelete,
    handleConfirmDelete,
    handleSubmit,
    handleCancel,
    handleSelectTemplate,
  };
};

export default useMessageTemplatesModal;
