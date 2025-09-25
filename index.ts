import TelegramBot from "node-telegram-bot-api"
import { PrismaClient } from "./generated/prisma"
import { Connection, Keypair } from "@solana/web3.js";
import { getBalanceMessage } from "./solana";

const prisma = new PrismaClient();

const token = process.env.TELEGRAM_BOT_TOKEN!;
const connection = new Connection(process.env.RPC_URL!);

const bot = new TelegramBot(token, { polling: true })

bot.onText(/\/start/, async (msg, match) => {

    const chatId = msg.chat.id;

    const existing = await prisma.users.findFirst({
        where: {
            tgUserId: chatId.toString()
        }
    })

    if (existing) {
        const publicKey = existing.publicKey;
        bot.sendMessage(chatId, `your public key is ${publicKey}`)

        const {empty, message} = await getBalanceMessage(publicKey.toString())

        if (empty) {
            bot.sendMessage(chatId, "your wallet is empty")
        }

    } else {
        const keyPair = Keypair.generate()

        await prisma.users.create({
            data: {
                tgUserId: chatId.toString(),
                publicKey: keyPair.publicKey.toBase58(),
                privateKey: keyPair.secretKey.toBase64()
            }
        })

        bot.sendMessage(chatId, `your publickey is ${keyPair.publicKey}`)
    }

    const options = {
        reply_markup: {
            inline_keyboard: [
                [
                    { text: 'PublicKey', callback_data: 'pubkey' },
                    { text: 'Good Note', callback_data: 'goodnote' }
                ]
            ]
        }
    };

    bot.on('callback_query', async (query) => {

        const data = query.data

        bot.answerCallbackQuery(query.id);

        if (data === 'pubkey') {
            const pubkey = await prisma.users.findFirst({
                where: {
                    tgUserId: chatId.toString()
                },
                select: {
                    publicKey: true
                }
            })


            return bot.sendMessage(chatId, `your pubkey is --- ${pubkey?.publicKey}`);
        }

        if (data === 'goodnote') {
            return bot.sendMessage(chatId, "Good boy!")
        }

    })

    bot.sendMessage(chatId, 'Choose an option:', options);
    bot.sendMessage(chatId, "WElcome mannnn!");
})