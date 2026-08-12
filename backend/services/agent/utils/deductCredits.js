import axios from "axios";

export const deductCredits = async(userId ,agent)=>{
    try {
        const {data} =  await axios.post(`${process.env.AUTH_SERVICE}/deduct-credits`,{userId , agent});


    console.log("💰 DEDUCT SUCCESS:", {
      userId,
      agent,
      response: data,
    });
        return data
    } catch (error) {
        console.error("🔥 DEDUCT CREDITS ERROR:", {
      userId,
      agent,
      message: error.message,
      status: error.response?.status,
      response: error.response?.data,
    });


    throw error;
  }
    
}