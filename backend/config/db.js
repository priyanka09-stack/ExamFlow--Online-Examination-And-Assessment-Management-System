import mongoose from "mongoose";

const connectdb = async()=>{try
    {await mongoose.connect(process.env.MONGO_URL);
        console.log("Successfully Connected")
    }catch(e){
        console.error("Error:",e.message);
        process.exit(1);
    }
}

export default connectdb;
