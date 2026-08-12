import axios from "axios";

export const checkCredits = async (userId, agent) => {
  try {
    const { data } = await axios.post(
      `${process.env.AUTH_SERVICE}/check-credits`,
      {
        userId,
        agent,
      }
    );

    return data;

  } catch (error) {
    console.error("🔥 CHECK CREDITS ERROR:", {
      userId,
      agent,
      message: error.message,
      status: error.response?.status,
      response: error.response?.data,
    });

    return {
      success: false,
      enoughCredits: false,
      message: "Unable to check credits.",
    };
  }
};