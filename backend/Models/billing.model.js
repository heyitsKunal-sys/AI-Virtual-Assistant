
import mongoose from "mongoose";

const billingSchema = new mongoose.Schema({
    userId: {
      type:
        mongoose.Schema.Types.ObjectId,

      ref: "User",
    },

    amount: Number,

    plan: String,

    paymentId: String,

    orderId: String,

    status: {
      type: String,

      enum: [
        "created",
        "paid",
        "failed",
      ],

      default: "created",
    },
},{timestamps:true})

billingSchema.index({orderId:1},{unique:true});
billingSchema.index({paymentId:1},{unique:true,partialFilterExpression:{paymentId:{$type:"string"}}});
const Billing = mongoose.model("Billing" , billingSchema)

export default Billing