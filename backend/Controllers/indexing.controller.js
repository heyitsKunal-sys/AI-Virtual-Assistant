import { canTrain } from "../services/domain.service.js";
import {
    addIndexingJob,
    indexingQueue
} from "../queues/indexing.queue.js";


export const trainWebsite = async (req, res) => {

    try {

        const userId = req.userId;
        const { websiteUrl } = req.body || {};

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (
            typeof websiteUrl !== "string" ||
            !websiteUrl.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Website URL is required"
            });
        }

        let url;

        try {

            url = new URL(websiteUrl.trim());

            if (
                !["http:", "https:"].includes(url.protocol) ||
                url.username ||
                url.password
            ) {
                throw new Error("Invalid URL");
            }

            url.hash = "";
            url.search = "";

        } catch {

            return res.status(400).json({
                success: false,
                message: "Invalid website URL"
            });
        }


        if (!(await canTrain(userId, url.origin))) return res.status(403).json({success:false,message:'Verify this website before training'});
        const job = await addIndexingJob(
            userId,
            url.href
        );


        return res.status(202).json({

            success: true,

            message: "Website indexing job accepted",

            jobId: job.jobId,

            status: job.status

        });

    } catch (error) {

        console.error(
            "Indexing Queue Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to queue indexing job"
        });
    }
};



export const getIndexingStatus = async (req, res) => {

    try {

        const { jobId } = req.params;
        const userId = req.userId;

        if (!userId) {

            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }


        const job = await indexingQueue.getJob(jobId);


        if (
            !job ||
            String(job.data.userId) !== String(userId)
        ) {

            return res.status(404).json({
                success: false,
                message: "Indexing job not found"
            });
        }


        const status = await job.getState();


        return res.status(200).json({

            success: true,

            jobId: job.id,

            status,

            progress: job.progress,

            website: job.data.websiteUrl,

            result: status === "completed"
                ? job.returnvalue
                : null,

            error: status === "failed"
                ? (["No website content found", "JavaScript rendering failed", "Unable to verify robots.txt", "No valid chunks generated", "Website authorization revoked or missing"].includes(job.failedReason) ? job.failedReason : "Website indexing failed — check indexing worker logs")
                : null

        });

    } catch (error) {

        console.error(
            "Job Status Error:",
            error.message
        );

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve job status"
        });
    }
};