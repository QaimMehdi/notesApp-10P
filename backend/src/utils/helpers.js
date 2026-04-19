// helper to format validation errors
export const formatValidationError = (errors) => {
  return errors.map(error => ({
    field: error.path,
    message: error.message
  }));
};

// helper to create api response
export const createResponse = (success, message, data = null) => {
  return {
    success,
    message,
    ...(data && { data })
  };
};
